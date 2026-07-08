import os
import pickle
import warnings
import logging

from src.preprocessing import preprocessing_text

os.environ['TF_CPP_MIN_LOG_LEVEL'] = '3'
os.environ["TF_ENABLE_ONEDNN_OPTS"] = "0"
os.environ["HF_HUB_DISABLE_SYMLINKS_WARNING"] = "1"
warnings.filterwarnings("ignore")
logging.getLogger('tensorflow').setLevel(logging.FATAL)

import numpy as np
import tensorflow as tf
import torch
from transformers import AutoTokenizer, AutoModel
import joblib
import json

from emotion_autoencoder import EmotionAutoencoder, MAE_Cosine


class EmotionPredictor:

    def __init__(self, models_dir: str = None):
        """
        Inițializează predictorul încărcând tokenizer-ul, modelul BERT, scaler-ul și autoencoderele antrenate.
        :param models_dir: Calea către directorul conținând fișierele modelelor antrenate.
        """

        if models_dir is None:
            script_dir = os.path.dirname(os.path.abspath(__file__))
            models_dir = os.path.join(script_dir, "..", "models")

        self.models_dir = os.path.abspath(models_dir)
        self.emotions = ['Tristețe', 'Surpriză', 'Frică', 'Furie', 'Neutru', 'Încredere', 'Bucurie']

        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        self.tokenizer = AutoTokenizer.from_pretrained("dumitrescustefan/bert-base-romanian-cased-v1")
        self.bert_model = AutoModel.from_pretrained("dumitrescustefan/bert-base-romanian-cased-v1")
        self.bert_model.to(self.device)
        self.bert_model.eval()

        self.scaler = joblib.load(os.path.join(models_dir, "global_minmax_scaler.pkl"))
        self.autoencoders = self._load_autoencoders()

        self.gap_thresholds = {
            'Tristețe': 0.020,
            'Surpriză': 0.18,
            'Frică': 0.15,
            'Furie': 0.055,
            'Neutru': 0.065,
            'Încredere': 0.25,
            'Bucurie': 0.11
        }

        self.confidence_gates = {
            'Tristețe': 0.28,
            'Surpriză': 0.16,
            'Frică': 0.18,
            'Furie': 0.22,
            'Neutru': 0.22,
            'Încredere': 0.12,
            'Bucurie': 0.20
        }

        thresholds_path = os.path.join(self.models_dir, "optimized_thresholds.json")
        if os.path.exists(thresholds_path):
            try:
                with open(thresholds_path, 'r', encoding='utf-8') as f:
                    opt_data = json.load(f)
                    self.gap_thresholds = opt_data.get('gap_thresholds', self.gap_thresholds)
                    self.confidence_gates = opt_data.get('confidence_gates', self.confidence_gates)
            except Exception as e:
                print(f"Nu s-au putut încărca pragurile optimizate: {e}")

        self.compatibility = {
            'Tristețe': {'Frică', 'Neutru', 'Furie', 'Surpriză'},
            'Surpriză': {'Bucurie', 'Frică', 'Neutru', 'Tristețe', 'Încredere'},
            'Frică': {'Tristețe', 'Surpriză', 'Neutru', 'Furie'},
            'Furie': {'Tristețe', 'Neutru', 'Frică'},
            'Neutru': {'Tristețe', 'Surpriză', 'Frică', 'Furie', 'Încredere', 'Bucurie'},
            'Încredere': {'Bucurie', 'Neutru', 'Surpriză', 'Tristețe'},
            'Bucurie': {'Surpriză', 'Încredere', 'Neutru', 'Tristețe'}
        }

    def _get_safe_filename(self, emotion_name: str) -> str:
        """
        Formatează numele emoției pentru a fi folosit ca nume de director (fără diacritice).
        :param emotion_name: Numele original al emoției.
        :return: Numele formatat.
        """

        return emotion_name.lower().replace("ă", "a").replace("â", "a").replace("î", "i").replace("ș", "s").replace("ț", "t")

    def _load_autoencoders(self) -> dict:
        """
        Încarcă ansamblul de autoencodere pentru fiecare emoție.
        :return: Dicționar ce conține instanțele autoencoderelor încărcate.
        """

        autoencoders = {}

        for emotion in self.emotions:
            safe_name = self._get_safe_filename(emotion)
            emotion_dir = os.path.join(self.models_dir, safe_name)

            if not os.path.exists(emotion_dir):
                continue

            weights = np.load(os.path.join(emotion_dir, "weights.npy"))

            with open(os.path.join(emotion_dir, "metadata.pkl"), 'rb') as f:
                n_models = pickle.load(f)

            ensemble = []
            for i in range(n_models):
                ae = EmotionAutoencoder(f"{emotion}_{i}", 768, latent_dim=48, noise_level=0.02)
                ae.model = tf.keras.models.load_model(
                    os.path.join(emotion_dir, f"ae_v{i}.keras"),
                    custom_objects={'MAE_Cosine': MAE_Cosine},
                    compile=False
                )
                ensemble.append(ae)

            autoencoders[emotion] = {'ensemble': ensemble, 'weights': weights}
        return autoencoders

    @torch.no_grad()
    def _get_bert_embedding(self, text: str) -> np.ndarray:
        """
        Extrage embedding-ul BERT folosind mean pooling cu attention mask.
        :param text: Textul preprocesat.
        :return: Embedding-ul reprezentativ sub formă de array NumPy (1D).
        """

        inputs = self.tokenizer(
            text,
            return_tensors="pt",
            truncation=True,
            padding=True,
            max_length=128
        )
        inputs = {key: value.to(self.device) for key, value in inputs.items()}

        outputs = self.bert_model(**inputs)

        token_embeddings = outputs.last_hidden_state
        attention_mask = inputs["attention_mask"]

        mask = attention_mask.unsqueeze(-1).expand(token_embeddings.size()).float()
        masked_embeddings = token_embeddings * mask

        sum_embeddings = masked_embeddings.sum(dim=1)
        sum_mask = mask.sum(dim=1)

        mean_embeddings = sum_embeddings / torch.clamp(sum_mask, min=1e-9)

        return mean_embeddings.cpu().numpy().squeeze()

    def predict(self, text: str) -> np.ndarray:
        """
        Procesează textul și calculează probabilitățile fiecărei emoții pe baza erorii de reconstrucție.
        :param text: Textul brut introdus de utilizator.
        :return: Array de probabilități normalizate (suma = 1.0) pentru toate emoțiile analizate.
        """

        cleaned_text = preprocessing_text(text)

        embedding = self._get_bert_embedding(cleaned_text)
        embedding = embedding.reshape(1, -1)
        embedding_scaled = self.scaler.transform(embedding).astype("float32")

        errors = []
        for emotion in self.emotions:
            ensemble_data = self.autoencoders[emotion]
            ensemble = ensemble_data['ensemble']
            weights = ensemble_data['weights']

            ensemble_errors = []
            for ae, weight in zip(ensemble, weights):
                error = ae.get_reconstruction_errors(embedding_scaled)[0]
                ensemble_errors.append(error * weight)

            weighted_error = np.sum(ensemble_errors)
            errors.append(weighted_error)

        errors = np.array(errors)

        sorted_idx = np.argsort(errors)
        best = sorted_idx[0]
        second = sorted_idx[1]

        best_emotion = self.emotions[best]
        second_emotion = self.emotions[second]

        labels = np.zeros(len(self.emotions))
        labels[best] = 1

        error_range = np.max(errors) - np.min(errors)

        if error_range > 0:
            norm_gap = (errors[second] - errors[best]) / error_range

            conf_gate = self.confidence_gates.get(best_emotion, 0.20)

            if norm_gap <= conf_gate:
                threshold = self.gap_thresholds.get(second_emotion, 0.08)

                if norm_gap < threshold and second_emotion in self.compatibility.get(best_emotion, set()):
                    labels[second] = 1

        max_error = np.max(errors)
        min_error = np.min(errors)

        if max_error > min_error:
            raw_probabilities = (max_error - errors) / (max_error - min_error)
        else:
            raw_probabilities = np.ones_like(errors)

        probabilities = raw_probabilities / np.sum(raw_probabilities)

        return probabilities

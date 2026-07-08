import os
import pickle
import warnings
import logging

from preprocessing import preprocessing_text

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

        self.scaler = joblib.load(os.path.join(models_dir, "global_minmax_scaler_weighted.pkl"))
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

        self.emotion_keywords = {
            'Furie': ['furios', 'furie', 'enervat', 'enervează', 'mânie', 'supărat',
                      'iritat', 'nervos', 'frustrat', 'indignat', 'clocotit', 'arde'],
            'Bucurie': ['bucurie', 'fericit', 'vesel', 'zâmb', 'râd', 'râs',
                        'entuziasm', 'energie', 'frumos', 'perfect', 'minunat', 'încântat'],
            'Tristețe': ['trist', 'tristețe', 'melancolie', 'plâng', 'lacrimi', 'singur',
                         'gol', 'greu', 'apăsător', 'durere'],
            'Frică': ['frică', 'teamă', 'anxietate', 'panică', 'îngrijorat', 'speriat',
                      'alertă', 'tensiune', 'stomac strâns']
        }

        self.emotions_db = ['Tristețe', 'Bucurie', 'Furie', 'Frică', 'Surpriză', 'Încredere', 'Neutru']
        self.index_mapping = {0: 0, 1: 4, 2: 3, 3: 2, 4: 6, 5: 5, 6: 1}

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

    def _adjust_probabilities_by_keywords(self, probabilities: np.ndarray, text: str) -> np.ndarray:
        text_lower = text.lower()
        adjusted_probs = probabilities.copy()

        emotion_scores = {}
        for emotion, keywords in self.emotion_keywords.items():
            score = sum(1 for keyword in keywords if keyword in text_lower)
            if score > 0:
                emotion_scores[emotion] = score

        if not emotion_scores:
            return adjusted_probs

        max_keyword_emotion = max(emotion_scores, key=emotion_scores.get)
        max_keyword_score = emotion_scores[max_keyword_emotion]

        if max_keyword_score >= 2:
            emotion_idx = self.emotions.index(max_keyword_emotion)
            db_idx = self.index_mapping[emotion_idx]

            current_prob = adjusted_probs[db_idx]

            if current_prob < 0.40:
                if max_keyword_score >= 3:
                    boost_amount = 0.30
                else:
                    boost_amount = 0.20

                target_prob = max(0.45, current_prob + boost_amount)
                actual_boost = target_prob - current_prob

                non_zero_indices = [i for i in range(len(adjusted_probs))
                                    if adjusted_probs[i] > 0 and i != db_idx]

                if non_zero_indices:
                    total_other = sum(adjusted_probs[non_zero_indices])

                    if total_other > 0:
                        for idx in non_zero_indices:
                            reduction_ratio = adjusted_probs[idx] / total_other
                            adjusted_probs[idx] = max(0, adjusted_probs[idx] - (actual_boost * reduction_ratio))

                    adjusted_probs[db_idx] = target_prob

                    total = np.sum(adjusted_probs)
                    if total > 0:
                        adjusted_probs = adjusted_probs / total

        return adjusted_probs

    def predict(self, text: str, max_emotions: int = 3, min_threshold: float = 0.05) -> np.ndarray:
        """
        Execută fluxul complet de predicție: Preprocesare -> BERT -> Autoencoder -> Decizie Adaptivă -> DB Map.
        :param text: Textul de analizat.
        :param max_emotions: Numărul maxim de emoții permise în rezultatul final.
        :param min_threshold: Pragul minim de probabilitate pentru a include o emoție secundară.
        :return: Array cu probabilități ordonate conform self.emotions_db.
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

        selected_emotions = [best]

        error_range = np.max(errors) - np.min(errors)
        if error_range > 0:
            norm_gap = (errors[second] - errors[best]) / error_range

            conf_gate = self.confidence_gates.get(best_emotion, 0.20)
            threshold = self.gap_thresholds.get(second_emotion, 0.08)

            if norm_gap <= conf_gate and norm_gap < threshold:
                if second_emotion in self.compatibility.get(best_emotion, set()):
                    selected_emotions.append(second)

        if len(selected_emotions) < max_emotions:
            inverted_errors = 1.0 / (errors + 1e-8)
            raw_probabilities = inverted_errors / np.sum(inverted_errors)

            for idx in sorted_idx[2:]:
                emotion = self.emotions[idx]
                prob = raw_probabilities[idx]

                if prob < min_threshold:
                    break

                if emotion in self.compatibility.get(best_emotion, set()):
                    selected_emotions.append(idx)
                    if len(selected_emotions) >= max_emotions:
                        break

        inverted_errors = 1.0 / (errors + 1e-8)
        raw_probabilities = inverted_errors / np.sum(inverted_errors)

        final_probabilities = np.zeros(len(self.emotions))

        if len(selected_emotions) > 0:
            selected_probs = raw_probabilities[selected_emotions]
            normalized_probs = selected_probs / np.sum(selected_probs)

            for i, idx in enumerate(selected_emotions):
                final_probabilities[idx] = normalized_probs[i]
        else:
            final_probabilities[best] = 1.0

        probabilities_db = np.zeros(len(self.emotions_db))
        for i, prob in enumerate(final_probabilities):
            db_index = self.index_mapping[i]
            probabilities_db[db_index] = prob

        probabilities_db = self._adjust_probabilities_by_keywords(probabilities_db, cleaned_text)

        return probabilities_db


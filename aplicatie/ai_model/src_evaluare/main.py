import warnings
import logging
import os

from sklearn.preprocessing import MinMaxScaler

from src_evaluare.autoencoder_general import build_autoencoder, train_autoencoder, get_encoder, encode_data

os.environ['TF_CPP_MIN_LOG_LEVEL'] = '3'
os.environ["TF_ENABLE_ONEDNN_OPTS"] = "0"
os.environ["HF_HUB_DISABLE_SYMLINKS_WARNING"] = "1"
warnings.filterwarnings("ignore")
logging.getLogger('tensorflow').setLevel(logging.FATAL)

import pickle
import joblib
import numpy as np
import pandas as pd
import tensorflow as tf

from augumentation import balance_emotions_with_augmentation
from plots import plot_confusion_matrices
from datetime import datetime
from logger import log_experiment
from emotion_autoencoder import EmotionAutoencoder, MAE_Cosine, train_emotion_autoencoders_ensemble, evaluate_top2_adaptive
from logistic_regression import evaluate_model_linear, train_model_linear
from metrics import compute_macro_metrics
from mlp_classifier import evaluate_mlp_classifier, tune_thresholds_mlp, train_mlp_classifier
from vectorizer import bert_weighted_pooling, tf_idf, word2vec, get_word2vec_embeddings
from data_loader import load_data
from preprocessing import preprocessing_text

pd.set_option('display.max_colwidth', None)

emotions = ['Tristețe', 'Surpriză', 'Frică', 'Furie', 'Neutru', 'Încredere', 'Bucurie']
models_dir = "../models"

def get_safe_filename(emotion_name):
    """
     Formatează numele emoției pentru a putea fi utilizat ca nume de fișier/director valid.
    Elimină majusculele și diacriticele românești.
    :param emotion_name: Numele original al emoției.
    :return: Numele formatat (ex: 'Încredere' -> 'incredere').
     """

    return emotion_name.lower().replace("ă", "a").replace("â", "a").replace("î", "i").replace("ș", "s").replace("ț","t")

def run_training_pipeline():
    """
    Execută fluxul complet de antrenare (Training Pipeline) de la zero.
    Etape:
    1. Încarcă datele brute de antrenament, validare și testare din fișiere JSON.
    2. Aplică augmentarea datelor (Data Augmentation) pe setul de antrenament pentru a echilibra clasele.
    3. Preprocesează textele și generează embedding-uri BERT (weighted pooling) pentru toate seturile.
    4. Aplică scalare (MinMaxScaler) pe datele rezultate.
    5. Antrenează un ansamblu de Autoencodere (Ensemble) specifice fiecărei emoții.
    6. Salvează pe disc modelele antrenate, ponderile, scaler-ul și datele procesate.
    7. Evaluează modelul imediat după antrenament pe validare și testare, generând metrici și grafice.
    """

    train_file = load_data("../data/train.json")
    valid_file = load_data("../data/valid.json")
    test_file = load_data("../data/test.json")

    text_train = train_file["text"].astype(str).tolist()
    text_valid = valid_file["text"].astype(str).tolist()
    text_test = test_file["text"].astype(str).tolist()

    agreed_labels_train = np.vstack(train_file["agreed_labels"].values)
    agreed_labels_valid = np.vstack(valid_file["agreed_labels"].values)
    agreed_labels_test = np.vstack(test_file["agreed_labels"].values)

    text_train_aug, labels_train_aug = balance_emotions_with_augmentation(text_train, agreed_labels_train, emotions)
    with open("../models/text_train_aug.pkl", 'wb') as f:
        pickle.dump(text_train_aug, f)
    np.save("../models/labels_train_aug.npy", labels_train_aug)

    text_preprocessed_train = [preprocessing_text(t) for t in text_train_aug]
    text_preprocessed_valid = [preprocessing_text(t) for t in text_valid]
    text_preprocessed_test = [preprocessing_text(t) for t in text_test]

    # BERT
    vectorized_train = bert_weighted_pooling(text_preprocessed_train, max_length=128, batch_size=16)
    vectorized_valid = bert_weighted_pooling(text_preprocessed_valid, max_length=128, batch_size=16)
    vectorized_test = bert_weighted_pooling(text_preprocessed_test, max_length=128, batch_size=16)

    np.save("../models/bert_train_embeddings_weighted.npy", vectorized_train)
    np.save("../models/bert_valid_embeddings_weighted.npy", vectorized_valid)
    np.save("../models/bert_test_embeddings_weighted.npy", vectorized_test)


    # TF-IDF
    # vectorized_train, vectorized_valid, vectorized_test, vectorized = tf_idf(text_preprocessed_train,text_preprocessed_valid, text_preprocessed_test)
    # joblib.dump(vectorized, "../models/tfidf_vectorizer.pkl")
    # print("Dimensiunile matricelor TF-IDF:")
    # print("vectorized_train shape:", vectorized_train.shape)
    # print("vectorized_valid shape:", vectorized_valid.shape)
    # print("vectorized_test  shape:", vectorized_test.shape)
    # print("\n")

    # Word2Vec
    # vectorized_train = text_train.apply(preprocessing_text).apply(str.split)
    # vectorized_valid = text_valid.apply(preprocessing_text).apply(str.split)
    # vectorized_test = text_test.apply(preprocessing_text).apply(str.split)
    # w2v_model = word2vec(texts = vectorized_train.tolist(), vector_size = 200, window = 5, min_count = 2, sg = 1)
    # vectorized_train = get_word2vec_embeddings(w2v_model, vectorized_train)
    # vectorized_valid = get_word2vec_embeddings(w2v_model, vectorized_valid)
    # vectorized_test  = get_word2vec_embeddings(w2v_model, vectorized_test)
    # # w2v_model.save("../models/word2vec_model.model")


    # MODEL LOGISTIC REGRESSION
    # agreed_labels_train_matrix = np.vstack(agreed_labels_train.values)
    # agreed_labels_valid_matrix = np.vstack(agreed_labels_valid.values)
    # agreed_labels_test_matrix = np.vstack(agreed_labels_test.values)
    # classifier_linear = train_model_linear(vectorized_train, agreed_labels_train_matrix)
    # probabilities = classifier_linear.predict_proba(vectorized_valid)
    # thresholds = tune_thresholds_mlp (probabilities, agreed_labels_valid_matrix)
    # # joblib.dump(classifier_linear, "../models/logreg.pkl")
    # # np.save("../models/logreg_thresholds.npy",thresholds)
    # # print("\nEvaluare Logistic Regression pe valid \n")
    # # evaluate_model_linear(classifier_linear, vectorized_valid, agreed_labels_valid_matrix, emotions, threshold = thresholds)
    # print("\nEvaluare Logistic Regression pe test \n")
    # evaluate_model_linear(classifier_linear, vectorized_test, agreed_labels_test_matrix, emotions, threshold = thresholds)
    # prob_test = classifier_linear.predict_proba(vectorized_test)
    # preds_test_lr = (prob_test >= thresholds).astype(int)
    # metrics_lr = compute_macro_metrics(agreed_labels_test_matrix, preds_test_lr)


    # MODEL AUTOENCODER GENERAL + MLP CLASSIFIER
    # agreed_labels_train_matrix = np.vstack(agreed_labels_train.values)
    # agreed_labels_valid_matrix = np.vstack(agreed_labels_valid.values)
    # agreed_labels_test_matrix = np.vstack(agreed_labels_test.values)
    # vectorized_train_dense = vectorized_train.astype("float32")
    # vectorized_valid_dense = vectorized_valid.astype("float32")
    # vectorized_test_dense = vectorized_test.astype("float32")
    # scaler = MinMaxScaler()
    # vectorized_train_dense = scaler.fit_transform(vectorized_train_dense)
    # vectorized_valid_dense = scaler.transform(vectorized_valid_dense)
    # vectorized_test_dense = scaler.transform(vectorized_test_dense)
    # # joblib.dump(scaler, "../models/global_minmax_scaler.pkl")
    # autoencoder = build_autoencoder(input_dim = vectorized_train_dense.shape[1])
    # autoencoder = train_autoencoder(autoencoder, vectorized_train_dense, agreed_labels_train_matrix, vectorized_valid_dense, agreed_labels_valid_matrix)
    # encoder = get_encoder(autoencoder)
    # # autoencoder.save("../models/global_autoencoder.keras")
    # # encoder.save("../models/global_encoder.keras")
    # encoded_train = encode_data(encoder, vectorized_train_dense)
    # encoded_valid = encode_data(encoder, vectorized_valid_dense)
    # encoded_test  = encode_data(encoder, vectorized_test_dense)
    # mlp = train_mlp_classifier(encoded_train, agreed_labels_train_matrix, encoded_valid, agreed_labels_valid_matrix)
    # probs_valid = mlp.predict(encoded_valid)
    # thresholds = tune_thresholds_mlp (probs_valid, agreed_labels_valid_matrix)
    # # mlp.save("../models/mlp_classifier.keras")
    # np.save("../models/mlp_thresholds.npy", thresholds)
    # # print("\nEvaluare Autoencoder pe valid \n")
    # # evaluate_mlp_classifier(mlp, encoded_valid, agreed_labels_valid_matrix, emotions, thresholds = thresholds)
    # print("\nEvaluare Autoencoder pe test \n")
    # evaluate_mlp_classifier(mlp, encoded_test, agreed_labels_test_matrix, emotions, thresholds = thresholds)
    # prob_test = mlp.predict(encoded_test)
    # preds_test_lr = (prob_test >= thresholds).astype(int)
    # metrics_ae = compute_macro_metrics(agreed_labels_test_matrix, preds_test_lr)

    scaler = MinMaxScaler()
    vectorized_train_dense = scaler.fit_transform(vectorized_train).astype("float32")
    vectorized_valid_dense = scaler.transform(vectorized_valid).astype("float32")
    vectorized_test_dense = scaler.transform(vectorized_test).astype("float32")
    joblib.dump(scaler, "../models/global_minmax_scaler_weighted.pkl")

    # MODEL AUTOENCODER PER EMOTION
    autoencoders = train_emotion_autoencoders_ensemble(
        vectorized_train_dense, labels_train_aug,
        vectorized_valid_dense, agreed_labels_valid,
        emotions
    )

    for emotion in emotions:
        if emotion not in autoencoders:
            continue

        safe_name = get_safe_filename(emotion)
        emotion_dir = os.path.join(models_dir, safe_name)
        os.makedirs(emotion_dir, exist_ok=True)

        ensemble_data = autoencoders[emotion]
        ensemble = ensemble_data['ensemble']
        weights = ensemble_data['weights']

        for i, ae in enumerate(ensemble):
            ae.model.save(os.path.join(emotion_dir, f"ae_v{i}.keras"))

        np.save(os.path.join(emotion_dir, "weights.npy"), weights)

        with open(os.path.join(emotion_dir, "metadata.pkl"), 'wb') as f:
            pickle.dump(len(ensemble), f)

    print("\nEvaluare Autoencoder pe valid \n")
    evaluate_top2_adaptive(
        autoencoders,
        vectorized_valid_dense,
        agreed_labels_valid,
        emotions
    )

    print("\nEvaluare Autoencoder pe test \n")
    prob_test_rec, _ = evaluate_top2_adaptive(
        autoencoders,
        vectorized_test_dense,
        agreed_labels_test,
        emotions
    )

    plot_confusion_matrices(agreed_labels_test, prob_test_rec, emotions, save_dir="../confusion")
    metrics_ae_rec = compute_macro_metrics(agreed_labels_test, prob_test_rec)

    log_experiment({
        "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "model": "Emotion_Autoencoder_Ensemble5_Diverse+Reconstruction",
        "vectorization": "BERT",
        "preprocessing": "enhanced_emotional",
        "ngram_range": "-",
        "max_features": "-",
        "min_df": "-",
        "vector_size": "-",
        "window": "-",
        "epochs_w2v": "-",
        "bert_pooling": "weighted_attention+data_augmentation",
        "bert_max_length": 128,
        "bert_embedding_dim": 768,
        "scaler": "minmax+LayerNor+GaussianNoise",
        "logreg_penalty": "-",
        "logreg_C": "-",
        "potential_tresholds": "adjusted_based_on_confusion",
        "latent_dim": "48(base)+56(Încredere)+80(Surpriză)+72(Frică)",
        "decision_rule": "Top2_Adaptive_PerEmotionGap",
        "reconstruction_metric": "MAE+Cosine",
        "emotion_decision": "adaptive_multi_label",
        "encoder_layers": "256-128-64",
        "dropout": 0.2,
        "loss_weights": "MAE+Cosine(0.6)",
        "learning_rate": 1.5e-3,
        "epochs": 40,
        "batch_size_ae": 32,
        "early_stop_patience": 10,
        "lr_reduce_factor": 0.2,
        "classifier": "ReconstructionThreshold Noise(Neutru=0.025 / Hard=0.012)",
        "ae_monitor": "val_loss",
        "mlp_layers": "-",
        "batch_size_mlp": "-",
        "gap_thresholds": "Tristețe:0.038,Surpriză:0.065,Frică:0.042,Furie:0.095,Neutru:0.120,Încredere:0.160,Bucurie:0.130",
        "confidence_gates": "Tristețe:0.23,Surpriză:0.19,Frică:0.26,Furie:0.19,Neutru:0.24,Încredere:0.18,Bucurie:0.19",
        "regularization": "L1L2(1e-4,1e-3)+ActivityReg(1e-3)",
        **metrics_ae_rec
    })

def run_evaluation_pipeline():
    """
    Execută fluxul de evaluare/inferență utilizând modelele deja salvate.
    Acest pipeline presupune că funcția `run_training_pipeline()` a fost rulată în trecut.
    Etape:
    1. Încarcă etichetele reale și embedding-urile salvate pe disc pentru validare și testare.
    2. Încarcă scaler-ul global și aplică transformarea.
    3. Încarcă toate modelele Autoencoder de pe disc (din directorul '../models').
    4. Aplică logica decizională adaptivă (Top-2 Adaptive) pe datele de evaluare.
    5. Calculează și loghează metricile finale de performanță (F1, Precision, Recall).
    6. Salvează matricile de confuzie pe disc.
    """

    emotions = ['Tristețe', 'Surpriză', 'Frică', 'Furie', 'Neutru', 'Încredere', 'Bucurie']

    train_file = load_data("../data/train.json")
    valid_file = load_data("../data/valid.json")
    test_file  = load_data("../data/test.json")

    text_train = train_file["text"].astype(str).tolist()
    text_valid = valid_file["text"].astype(str).tolist()
    text_test = test_file["text"].astype(str).tolist()

    agreed_labels_train = np.vstack(train_file["agreed_labels"].values)
    agreed_labels_valid = np.vstack(valid_file["agreed_labels"].values)
    agreed_labels_test  = np.vstack(test_file["agreed_labels"].values)

    labels_train_aug = np.load("../models/labels_train_aug.npy")

    vectorized_train = np.load("../models/bert_train_embeddings_weighted.npy")
    vectorized_valid = np.load("../models/bert_valid_embeddings_weighted.npy")
    vectorized_test  = np.load("../models/bert_test_embeddings_weighted.npy")

    scaler = joblib.load("../models/global_minmax_scaler_weighted.pkl")
    vectorized_train_dense = scaler.transform(vectorized_train).astype("float32")
    vectorized_valid_dense = scaler.transform(vectorized_valid).astype("float32")
    vectorized_test_dense = scaler.transform(vectorized_test).astype("float32")

    autoencoders = {}
    for emotion in emotions:
        safe_name = get_safe_filename(emotion)
        emotion_dir = os.path.join(models_dir, safe_name)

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

    print("\nEvaluare Autoencoder pe valid \n")
    evaluate_top2_adaptive(
        autoencoders,
        vectorized_valid_dense,
        agreed_labels_valid,
        emotions
    )
    print("\nEvaluare Autoencoder pe test \n")
    prob_test_rec, _ = evaluate_top2_adaptive(
        autoencoders,
        vectorized_test_dense,
        agreed_labels_test,
        emotions
    )

    plot_confusion_matrices(agreed_labels_test, prob_test_rec, emotions, save_dir="../confusion")
    metrics_ae_rec = compute_macro_metrics(agreed_labels_test, prob_test_rec)

    log_experiment({
        "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "model": "Emotion_Autoencoder_Ensemble5_Diverse+Reconstruction",
        "vectorization": "BERT",
        "preprocessing": "enhanced_emotional",
        "ngram_range": "-",
        "max_features": "-",
        "min_df": "-",
        "vector_size": "-",
        "window": "-",
        "epochs_w2v": "-",
        "bert_pooling": "weighted_attention+data_augmentation",
        "bert_max_length": 128,
        "bert_embedding_dim": 768,
        "scaler": "minmax+LayerNor+GaussianNoise",
        "logreg_penalty": "-",
        "logreg_C": "-",
        "potential_tresholds": "adjusted_based_on_confusion",
        "latent_dim": "48(base)+56(Încredere)+80(Surpriză)+72(Frică)",
        "decision_rule": "Top2_Adaptive_PerEmotionGap",
        "reconstruction_metric": "MAE+Cosine",
        "emotion_decision": "adaptive_multi_label",
        "encoder_layers": "256-128-64",
        "dropout": 0.2,
        "loss_weights": "MAE+Cosine(0.6)",
        "learning_rate": 1.5e-3,
        "epochs": 40,
        "batch_size_ae": 32,
        "early_stop_patience": 10,
        "lr_reduce_factor": 0.2,
        "classifier": "ReconstructionThreshold Noise(Neutru=0.025 / Hard=0.012)",
        "ae_monitor": "val_loss",
        "mlp_layers": "-",
        "batch_size_mlp": "-",
        "gap_thresholds": "Tristețe:0.038,Surpriză:0.065,Frică:0.042,Furie:0.095,Neutru:0.120,Încredere:0.160,Bucurie:0.130",
        "confidence_gates": "Tristețe:0.23,Surpriză:0.19,Frică:0.26,Furie:0.19,Neutru:0.24,Încredere:0.18,Bucurie:0.19",
        "regularization": "L1L2(1e-4,1e-3)+ActivityReg(1e-3)",
        **metrics_ae_rec
    })

if __name__ == "__main__":
    run_evaluation_pipeline()

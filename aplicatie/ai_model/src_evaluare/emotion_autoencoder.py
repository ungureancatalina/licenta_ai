import numpy as np
import pandas as pd
from keras import Input, Model
from keras.layers import Dense, Dropout, LayerNormalization
from keras.optimizers import Adam
from keras.src.callbacks import EarlyStopping, ReduceLROnPlateau
from keras.src.layers import GaussianNoise, ActivityRegularization
from sklearn.metrics import accuracy_score, classification_report, f1_score
from keras.regularizers import l1_l2
import tensorflow as tf
from keras.losses import Loss


class EmotionAutoencoder:
    """
    Clasă de tip wrapper pentru un Autoencoder specific unei singure emoții.
    """

    def __init__(self, emotion_name: str, input_dim: int, latent_dim = 48, noise_level = 0.02 ):
        self.emotion = emotion_name
        self.model = build_reconstruction_autoencoder(input_dim, latent_dim = latent_dim, noise_level = noise_level)

    def train(self, vectorized_train_dense, vectorized_valid_dense, epochs = 40, batch_size = 32):
        """
        Antrenează autoencoderul să reconstruiască doar datele corespunzătoare emoției sale.
        """

        stop = EarlyStopping(monitor = 'val_loss', patience = 10, restore_best_weights = True)
        reduce_lr = ReduceLROnPlateau(monitor = 'val_loss', factor = 0.2, patience = 3, min_lr = 1e-6, verbose = 0)
        self.model.fit(vectorized_train_dense, vectorized_train_dense, validation_data = (vectorized_valid_dense, vectorized_valid_dense),epochs = epochs, batch_size = batch_size, shuffle = True, verbose = 0, callbacks = [stop, reduce_lr])

    def get_reconstruction_errors(self, vectorized_train_dense):
        """
        Calculează eroarea de reconstrucție (Mean Absolute Error) pentru un set de date.
        Textele care aparțin acestei emoții vor avea erori mici, iar celelalte erori mari.
        """
        reconstructed = self.model.predict(vectorized_train_dense, verbose=0)
        return np.mean(np.abs(vectorized_train_dense - reconstructed), axis=1)


class MAE_Cosine(Loss):
    """
    Funcție de pierdere (loss) personalizată care combină Mean Absolute Error (MAE)
    și Cosine Loss pentru a penaliza atât diferența de magnitudine, cât și de direcție.
    """

    def __init__(self, alpha=0.6):
        """
        :param alpha: Ponderea acordată erorii MAE (1-alpha va fi ponderea pentru Cosine Loss).
        """

        super().__init__()
        self.alpha = alpha

    def call(self, original, reconstructed):
        """
        Calculează pierderea combinată.
        """

        mae_loss = tf.reduce_mean(tf.abs(original - reconstructed), axis=1)
        original_emb = tf.nn.l2_normalize(original, axis=1)
        reconstructed_emb = tf.nn.l2_normalize(reconstructed, axis=1)
        cosine_loss = 1 - tf.reduce_sum(original_emb * reconstructed_emb, axis=1)
        return self.alpha * mae_loss + (1 - self.alpha) * cosine_loss


def build_reconstruction_autoencoder(input_dim, latent_dim=48, noise_level=0.02):
    """
    Construiește arhitectura unui Autoencoder robust pentru reconstrucția embedding-urilor.
    Folosește zgomot Gaussian și regularizări complexe (L1, L2, Activity) pentru a preveni overfitting-ul.
    :param input_dim: Dimensiunea vectorului de intrare (ex: 768 pentru BERT).
    :param latent_dim: Dimensiunea spațiului latent (stadiul de compresie maximă).
    :param noise_level: Nivelul de zgomot Gaussian aplicat la intrare.
    :return: Model Keras compilat.
    """

    input_layer = Input(shape=(input_dim,))
    noisy_input = GaussianNoise(noise_level)(input_layer)
    normalized = LayerNormalization()(noisy_input)

    encoded = Dense(256, activation='relu',
                    kernel_regularizer=l1_l2(l1=1e-4, l2=1e-3),
                    kernel_initializer='he_normal')(normalized)
    encoded = LayerNormalization()(encoded)
    encoded = Dropout(0.2)(encoded)

    encoded = Dense(128, activation='relu',
                    kernel_regularizer=l1_l2(l1=1e-4, l2=1e-3))(encoded)
    encoded = LayerNormalization()(encoded)
    encoded = Dropout(0.2)(encoded)

    encoded = Dense(64, activation='relu',
                    kernel_regularizer=l1_l2(l1=1e-4, l2=1e-3))(encoded)
    encoded = LayerNormalization()(encoded)


    latent = Dense(latent_dim, activation='linear', name='encoding',
                   kernel_regularizer=l1_l2(l1=0, l2=1e-3))(encoded)
    latent = ActivityRegularization(l1=1e-3)(latent)

    decoded = Dense(64, activation='relu')(latent)
    decoded = Dense(128, activation='relu')(decoded)
    decoded = Dense(256, activation='relu')(decoded)
    reconstructed = Dense(input_dim, activation='linear')(decoded)

    model = Model(inputs=input_layer, outputs=reconstructed)
    optimizer = Adam(learning_rate=1.5e-3)
    model.compile(optimizer=optimizer, loss=MAE_Cosine(alpha=0.6))

    return model


def train_emotion_autoencoders_ensemble(vectorized_train_dense, agreed_labels_train_matrix,
                                        vectorized_valid_dense, agreed_labels_valid_matrix, emotions):
    """
    Antrenează un ansamblu (ensemble) de autoencodere pentru fiecare emoție folosind configurații diferite.
    :return: Dicționar care conține modelele (ensemble) și ponderile lor (weights) pentru fiecare emoție.
    """

    autoencoders = {}
    configs = [
        {'latent_mult': 1.0, 'noise_mult': 1.0, 'dropout': 0.3},
        {'latent_mult': 0.75, 'noise_mult': 0.8, 'dropout': 0.25},
        {'latent_mult': 1.25, 'noise_mult': 1.2, 'dropout': 0.35},
        {'latent_mult': 1.0, 'noise_mult': 0.6, 'dropout': 0.2},
        {'latent_mult': 1.5, 'noise_mult': 1.5, 'dropout': 0.4},
    ]

    for i, emotion in enumerate(emotions):
        current_emotion_train = vectorized_train_dense[agreed_labels_train_matrix[:, i] == 1]
        current_emotion_valid = vectorized_valid_dense[agreed_labels_valid_matrix[:, i] == 1]
        if len(current_emotion_train) < 5:
            continue

        if emotion == "Neutru":
            base_latent_dim = 48
            base_noise = 0.025
        elif emotion == "Încredere":
            base_latent_dim = 56
            base_noise = 0.015
        elif emotion =="Surpriză":
            base_latent_dim = 80
            base_noise = 0.012
        elif emotion == "Frică":
            base_latent_dim = 72
            base_noise = 0.013
        else:
            base_latent_dim = 48
            base_noise = 0.02

        ensemble = []
        weights = []
        for j, config in enumerate(configs):
            current_latent = int(base_latent_dim * config['latent_mult'])
            current_noise = base_noise * config['noise_mult']

            autoencoder = EmotionAutoencoder(f"{emotion}_{j}", vectorized_train_dense.shape[1],
                                             latent_dim=current_latent, noise_level=current_noise)
            autoencoder.train(current_emotion_train, current_emotion_valid, epochs=40, batch_size=32)

            val_errors = autoencoder.get_reconstruction_errors(current_emotion_valid)
            weight = 1.0 / (np.median(val_errors) + 1e-8)
            weights.append(weight)

            ensemble.append(autoencoder)

        weights = np.array(weights) / np.sum(weights)
        autoencoders[emotion] = {'ensemble': ensemble, 'weights': weights}

    return autoencoders


def evaluate_top2_adaptive(model, data_labels, true_labels, emotions):
    """
    Evaluează ansamblul de autoencodere și aplică o logică avansată de decizie (Adaptive Top-2).
    Modelul alege a doua emoție doar dacă eroarea ei este suficient de apropiată de prima
    și cele două emoții sunt considerate compatibile.
    :return: Tuplu (Matrice cu Predicțiile Finale, DataFrame cu Acuratețea per emoție).
    """

    error_matrix = []
    for emotion in emotions:
        ensemble_data = model[emotion]
        ensemble = ensemble_data['ensemble']
        weights = ensemble_data['weights']

        ensemble_errors = []
        for ae, w in zip(ensemble, weights):
            errs = ae.get_reconstruction_errors(data_labels)
            ensemble_errors.append(errs * w)

        error_matrix.append(np.sum(ensemble_errors, axis=0))

    error_matrix = np.vstack(error_matrix).T

    gap_thresholds = {
        'Tristețe': 0.038,
        'Surpriză': 0.065,
        'Frică': 0.042,
        'Furie': 0.095,
        'Neutru': 0.120,
        'Încredere': 0.160,
        'Bucurie': 0.130
    }

    confidence_gates = {
        'Tristețe': 0.23,
        'Surpriză': 0.19,
        'Frică': 0.26,
        'Furie': 0.19,
        'Neutru': 0.24,
        'Încredere': 0.18,
        'Bucurie': 0.19
    }

    compatibility = {
        'Tristețe': {'Frică', 'Furie', 'Surpriză'},
        'Surpriză': {'Bucurie', 'Frică', 'Tristețe', 'Încredere'},
        'Frică': {'Tristețe', 'Surpriză', 'Furie'},
        'Furie': {'Tristețe', 'Surpriză', 'Frică'},
        'Neutru': {'Tristețe', 'Surpriză', 'Furie', 'Bucurie'},
        'Încredere': {'Bucurie', 'Surpriză'},
        'Bucurie': {'Surpriză', 'Încredere', 'Neutru'}
    }

    pred = np.zeros_like(true_labels)
    multi_label_count = 0

    for i in range(len(error_matrix)):
        errors = error_matrix[i]
        sorted_idx = np.argsort(errors)
        best = sorted_idx[0]
        second = sorted_idx[1]

        best_emotion = emotions[best]
        second_emotion = emotions[second]

        pred[i, best] = 1

        error_range = np.max(errors) - np.min(errors)
        if error_range > 0:
            norm_gap = (errors[second] - errors[best]) / error_range
        else:
            continue

        conf_gate = confidence_gates.get(best_emotion, 0.20)
        if norm_gap > conf_gate:
            continue

        threshold = gap_thresholds.get(second_emotion, 0.08)
        if norm_gap < threshold and second_emotion in compatibility.get(best_emotion, set()):
            pred[i, second] = 1
            multi_label_count += 1

    print(f"Classification Report (Top-2 adaptive + confidence gating, {multi_label_count} multi-label):")
    print(classification_report(true_labels, pred, target_names=emotions, zero_division=0))

    acc_rows = []
    for j, emotion in enumerate(emotions):
        acc_rows.append([emotion, accuracy_score(true_labels[:, j], pred[:, j])])
    acc_table = pd.DataFrame(acc_rows, columns=["Emoție", "Acuratețe"])
    print("Acuratețea pe fiecare emoție:\n", acc_table)

    return pred, acc_table

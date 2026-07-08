from keras import Input
from keras.models import Model
from keras.layers import Dense
from keras.optimizers import Adam
from keras.src.callbacks import ReduceLROnPlateau, EarlyStopping
from keras.src.layers import Dropout, LayerNormalization


def build_autoencoder(input_dim, latent_dim = 128, num_labels = 7):
    """
    Construiește un model Autoencoder multi-task folosind Keras Functional API.
    Modelul are două ramuri de ieșire:
    1. O ramură de reconstrucție a datelor de intrare (învățare nesupervizată).
    2. O ramură de clasificare a emoțiilor (învățare supervizată).
    :param input_dim: Dimensiunea vectorului de intrare.
    :param latent_dim: Dimensiunea spațiului latent (stratul de compresie - bottleneck).
    :param num_labels: Numărul de clase (emoții) pentru care se face clasificarea.
    :return: Modelul Keras compilat.
    """

    input_layer = Input(shape = (input_dim,))

    encoded = Dense(4096, activation = 'relu')(input_layer)
    encoded = LayerNormalization()(encoded)
    encoded = Dropout(0.3)(encoded)

    encoded = Dense(1024, activation = 'relu')(encoded)
    encoded = LayerNormalization()(encoded)
    encoded = Dropout(0.3)(encoded)

    encoded = Dense(512, activation = 'relu')(encoded)
    encoded = LayerNormalization()(encoded)

    latent = Dense(latent_dim, activation = 'linear', name = 'encoding')(encoded)

    decoded = Dense(512, activation = 'relu')(latent)
    decoded = Dense(1024, activation = 'relu')(decoded)
    decoded = Dense(4096, activation = 'relu')(decoded)
    reconstructed = Dense(input_dim, activation = 'sigmoid', name = "reconstruction")(decoded)

    classifier = Dense(256, activation = 'relu')(latent)
    classified = Dropout(0.3)(classifier)
    outputs = Dense(num_labels, activation = 'sigmoid', name="emotion_classification")(classified)

    autoencoder = Model(inputs = input_layer, outputs = [reconstructed, outputs])
    autoencoder.compile(optimizer = Adam(learning_rate = 5e-4),
    loss = {
        "reconstruction": "mse",
        "emotion_classification": "binary_crossentropy"
    }, loss_weights = {
    'reconstruction': 0.5,
    'emotion_classification': 3.0
    })

    return autoencoder


def get_encoder(autoencoder_model):
    """
    Extrage sub-rețeaua de encodare dintr-un autoencoder complet.
    Acest encoder poate fi folosit ulterior pentru a reduce dimensionalitatea unor date noi.
    :param autoencoder_model: Modelul autoencoder Keras deja antrenat.
    :return: Un model Keras reprezentând doar partea de encoder (până la stratul latent).
    """

    encoder = Model(inputs = autoencoder_model.inputs, outputs = autoencoder_model.get_layer("encoding").output)
    return encoder

def train_autoencoder(autoencoder_model, train_data_dense, train_labels, valid_data_dense, valid_labels, epochs = 40, batch_size = 64):
    """
    Antrenează modelul autoencoder multi-task pe datele furnizate.
    Utilizează callback-uri pentru a opri antrenamentul devreme (EarlyStopping)
    și a reduce rata de învățare (ReduceLROnPlateau) dacă performanța stagnează.
    :param autoencoder_model: Modelul autoencoder neantrenat.
    :param train_data_dense: Datele de antrenament (features).
    :param train_labels: Etichetele pentru setul de antrenament.
    :param valid_data_dense: Datele de validare (features).
    :param valid_labels: Etichetele pentru setul de validare.
    :param epochs: Numărul maxim de epoci de antrenament.
    :param batch_size: Dimensiunea batch-ului.
    :return: Modelul autoencoder antrenat.
    """

    stop = EarlyStopping(monitor = 'val_emotion_classification_loss', mode = 'min', patience = 5, restore_best_weights = True)
    learning_rate_reduction = ReduceLROnPlateau(monitor = 'val_emotion_classification_loss', mode = 'min', patience = 3, factor = 0.3, min_lr = 1e-5)
    autoencoder_model.fit(train_data_dense,
    {
        "reconstruction": train_data_dense,
        "emotion_classification": train_labels
    },
    validation_data = (valid_data_dense,
    {
        "reconstruction": valid_data_dense,
        "emotion_classification": valid_labels
    }),
    epochs = epochs, batch_size = batch_size, callbacks = [stop, learning_rate_reduction], verbose = 1
    )

    return autoencoder_model

def encode_data(encoder, dense_vectors):
    """
    Transformă (encodează) date dense într-o reprezentare comprimată în spațiul latent
    folosind modelul encoder antrenat.
    :param encoder: Modelul Keras reprezentând encoder-ul.
    :param dense_vectors: Array Numpy conținând datele originale ce trebuie codificate.
    :return: Array Numpy conținând reprezentările latente (embeddings).
    """

    return encoder.predict(dense_vectors)

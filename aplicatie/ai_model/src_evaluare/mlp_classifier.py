import numpy as np
from keras.models import Sequential
from keras.layers import Dense
from keras.src.callbacks import EarlyStopping, ReduceLROnPlateau
from keras.src.layers import BatchNormalization, Dropout
import pandas as pd
from sklearn.metrics import classification_report, accuracy_score
from sklearn.metrics import f1_score

def build_mlp_classifier(input_dim, output_dim):
    """
    Construiește un model Multi-Layer Perceptron (MLP) folosind Keras Sequential API.
    :param input_dim: Dimensiunea vectorului de intrare (numărul de trăsături).
    :param output_dim: Numărul de clase de ieșire (emoții posibile).
    :return: Modelul MLP Keras compilat.
    """

    model = Sequential()
    model.add(Dense(512, input_dim = input_dim, activation = 'relu'))
    model.add(BatchNormalization())
    model.add(Dropout(0.3))

    model.add(Dense(256, activation = 'relu'))
    model.add(BatchNormalization())
    model.add(Dropout(0.3))

    model.add(Dense(128, activation = 'relu'))
    model.add(BatchNormalization())
    model.add(Dropout(0.2))

    model.add(Dense(output_dim, activation = 'sigmoid'))

    model.compile(optimizer = 'adam', loss = 'binary_crossentropy', metrics = ['accuracy'])
    return model

def train_mlp_classifier(encoded_train, train_labels, encoded_valid, valid_labels, batch_size = 32, epochs = 40):
    """
    Antrenează modelul MLP pe datele specificate, utilizând callback-uri pentru oprire timpurie și reducerea ratei de învățare.
    :param encoded_train: Datele de antrenament.
    :param train_labels: Etichetele setului de antrenament.
    :param encoded_valid: Datele de validare.
    :param valid_labels: Etichetele setului de validare.
    :param batch_size: Dimensiunea batch-ului.
    :param epochs: Numărul maxim de epoci.
    :return: Modelul MLP Keras antrenat.
    """

    model = build_mlp_classifier(input_dim = encoded_train.shape[1], output_dim = train_labels.shape[1])

    stop = EarlyStopping(monitor = 'val_loss', patience = 5, restore_best_weights = True)
    learning_rate_reduction = ReduceLROnPlateau(monitor = 'val_loss', factor = 0.5, patience = 3, min_lr = 1e-5)

    model.fit(encoded_train, train_labels, validation_data = (encoded_valid, valid_labels),
              epochs = epochs, batch_size = batch_size, callbacks = [stop, learning_rate_reduction], verbose = 1)

    return model



def tune_thresholds_mlp(data_labels, valid_data_labels):
    """
    Ajustează pragurile de decizie (thresholds) pentru fiecare emoție pe baza scorului F1.
    :param data_labels: Probabilitățile prezise de model pe setul de validare.
    :param valid_data_labels: Etichetele reale ale setului de validare.
    :return: Un array conținând cele mai bune praguri pentru fiecare clasă.
    """

    labels = data_labels.shape[1]
    best_thresholds = np.zeros(labels)

    for i in range(labels):
        best_f1 = -1.0
        best_threshold = 0.5
        for threshold in np.linspace(0.1, 0.9, 17):
            predicted_labels = (data_labels[:, i] >= threshold).astype(int)
            f1 = f1_score(valid_data_labels[:, i], predicted_labels, zero_division = 0, average='binary')
            if f1 > best_f1:
                best_f1 = f1
                best_threshold = threshold
        best_thresholds[i] = best_threshold

    return best_thresholds

def evaluate_mlp_classifier(model, data_labels, valid_data_labels, emotions, thresholds = None):
    """
    Evaluează modelul MLP și afișează raportul de performanță.
    :param model: Modelul Keras antrenat.
    :param data_labels: Datele de testare/validare.
    :param valid_data_labels: Etichetele reale aferente datelor.
    :param emotions: Lista numelor emoțiilor.
    :param thresholds: Array de praguri; dacă lipsește, se folosește 0.5.
    :return: Un tuplu conținând predicțiile finale (binare) și DataFrame-ul cu acuratețea per clasă.
    """

    predictions = model.predict(data_labels)
    if thresholds is None:
        thresholds = np.full(predictions.shape[1], 0.5)
    predicted_labels = (predictions > thresholds).astype(int)

    print("Classification Report:")
    print(classification_report(valid_data_labels, predicted_labels, target_names = emotions, zero_division = 0))

    acurracy_rows = []
    for i, emotion in enumerate(emotions):
        accuracy = accuracy_score(valid_data_labels[:, i], predicted_labels[:, i])
        acurracy_rows.append([emotion, accuracy])

    accuracy_table = pd.DataFrame(acurracy_rows, columns = ["Emoție", "Acuratețe"])
    print("Acuratețea pe fiecare emoție:\n", accuracy_table)

    return predicted_labels, accuracy_table


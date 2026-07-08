from sklearn.linear_model import LogisticRegression
from sklearn.multiclass import OneVsRestClassifier
from sklearn.metrics import classification_report, accuracy_score
import pandas as pd
import numpy as np

def train_model_linear(vectorized_train, agreed_labels_train_matrix, C = 1.0):
    """
    Antrenează un model de clasificare One-vs-Rest folosind Logistic Regression,
    gestionând dezechilibrul claselor.
    :param vectorized_train: Datele de antrenament vectorizate.
    :param agreed_labels_train_matrix: Etichetele corespunzătoare setului de antrenament.
    :param C: Parametrul de regularizare (invers proporțional cu puterea regularizării).
    :return: Modelul OneVsRestClassifier antrenat.
    """

    logistic_regression = LogisticRegression(max_iter = 1000,n_jobs = -1,solver = 'lbfgs', class_weight = 'balanced', penalty = "l2", C = C)
    one_vs_rest_classifier = OneVsRestClassifier(logistic_regression)
    one_vs_rest_classifier.fit(vectorized_train, agreed_labels_train_matrix)
    return one_vs_rest_classifier

def evaluate_model_linear(one_vs_rest_classifier, vectorized_data, agreed_labels_matrix, emotions, threshold = None):
    """
    Evaluează un model de clasificare liniară și afișează raportul de clasificare.
    :param one_vs_rest_classifier: Modelul antrenat ce urmează a fi evaluat.
    :param vectorized_data: Datele vectorizate pentru evaluare.
    :param agreed_labels_matrix: Etichetele reale pentru comparare.
    :param emotions: Lista numelor de emoții (target names).
    :param threshold: Pragul de decizie (default este 0.55 pentru toate clasele).
    :return: None
    """

    predictions_probabilities = one_vs_rest_classifier.predict_proba(vectorized_data)

    if threshold is None:
        threshold = np.full(predictions_probabilities.shape[1], 0.55)

    predictions = (predictions_probabilities > threshold).astype(int)
    print("Classification Report:", classification_report(agreed_labels_matrix, predictions, target_names=emotions, zero_division=0))

    accuracy_rows = []
    for i,emotion in enumerate(emotions):
        accuracy=accuracy_score(agreed_labels_matrix[:,i], predictions[:,i])
        accuracy_rows.append([emotion,accuracy])

    accuracy_table = pd.DataFrame(accuracy_rows, columns = ["Emoție","Acuratețe"])
    print("Acuratețea pe fiecare emoție:\n", accuracy_table)


from sklearn.feature_extraction.text import TfidfVectorizer
from gensim.models import Word2Vec
import numpy as np
import torch
from transformers import AutoTokenizer, AutoModel

DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
MODEL_NAME = "dumitrescustefan/bert-base-romanian-cased-v1"

tokenizer = AutoTokenizer.from_pretrained(MODEL_NAME)
model = AutoModel.from_pretrained(MODEL_NAME,attn_implementation="eager")
model.to(DEVICE)
model.eval()

def tf_idf(text_train, text_valid, text_test, max_features = 25000):
    """
    Vectorizează textele folosind TF-IDF.
    Utilizează n-gramuri de la 1 la 3 și elimină termenii care apar în mai puțin de 2 documente.
    :param text_train: textele de antrenament
    :param text_valid: textele de validare
    :param text_test: textele de testare
    :param max_features: numărul maxim de caracteristici (termeni) de reținut
    :return: vectorized_train, vectorized_valid, vectorized_test, vectorizer
    """

    vectorizer = TfidfVectorizer(max_features = max_features, ngram_range = (1,3), min_df = 2)
    vectorized_train = vectorizer.fit_transform(text_train)
    vectorized_valid = vectorizer.transform(text_valid)
    vectorized_test = vectorizer.transform(text_test)
    return vectorized_train, vectorized_valid, vectorized_test,vectorizer

def word2vec(texts, vector_size = 200, window = 8, min_count = 2, workers = 4, sg = 1, epochs = 30):
    """
    Antrenează un model Word2Vec pe textele date.
    :param texts: Lista de texte pentru antrenarea modelului.
    :param vector_size: Dimensiunea vectorilor de cuvinte.
    :param window: Fereastra maximă de distanță între cuvântul curent și cel prezis într-o propoziție.
    :param min_count: Ignoră toate cuvintele cu o frecvență totală mai mică decât aceasta.
    :param workers: Numărul de thread-uri utilizate pentru antrenare.
    :param sg: Algoritmul de antrenare: 1 pentru skip-gram; altfel CBOW.
    :param epochs: Numărul de iterații peste corpus.
    :return: Modelul Word2Vec antrenat.
    """

    model = Word2Vec(sentences = texts, vector_size = vector_size, window = window, min_count = min_count, workers = workers, sg = sg)
    model.train(texts, total_examples = len(texts), epochs = epochs)
    return model

def get_word2vec_embeddings(model, texts):
    """
    Obține reprezentările vectoriale pentru textele date folosind modelul Word2Vec antrenat.
    Ține cont de cuvintele necunoscute prin utilizarea unui vector zero.
    Ține cont de lungimea variabilă a textelor prin calcularea mediei vectorilor cuvintelor.
    Ține cont de tipul de date pentru compatibilitate cu Keras.
    :param model: Modelul Word2Vec antrenat.
    :param texts: Lista de texte pentru care se obțin reprezentările vectoriale.
    :return: Reprezentările vectoriale ale textelor sub formă de array NumPy.
    """

    vector_size = model.vector_size
    vectors = []
    for text in texts:
        vector = [model.wv[word] for word in text if word in model.wv]
        if len(vector) > 0:
            vectors.append(np.mean(vector, axis = 0))
        else:
            vectors.append(np.zeros(vector_size))
    return np.array(vectors, dtype = "float32")

@torch.no_grad()
def bert(texts, max_length = 128, batch_size = 16):
    """
    Obține reprezentările BERT pentru textele date.
    Folosește mean pooling pentru a obține o singură reprezentare per text.
    Ține cont de limitările de memorie prin procesarea în batch-uri.
    Ține cont de utilizarea GPU dacă este disponibil.
    Ține cont de tipul de date pentru compatibilitate cu alte modele.
    :param texts: Lista de texte pentru care se obțin reprezentările BERT.
    :param max_length: Lungimea maximă a secvenței de tokeni.
    :param batch_size: Dimensiunea batch-ului pentru procesare.
    :return: Reprezentările BERT ale textelor sub formă de array NumPy.
    """
    embeddings = []
    for i in range(0, len(texts), batch_size):
        batch_texts = texts[i:i + batch_size]

        encoded_input = tokenizer(batch_texts, padding = True, truncation = True, max_length = max_length, return_tensors = 'pt')
        encoded_input = {key: value.to(DEVICE) for key, value in encoded_input.items()}
        outputs = model(**encoded_input)

        token_embeddings = outputs.last_hidden_state
        attention_mask = encoded_input["attention_mask"]

        mask = attention_mask.unsqueeze(-1).expand(token_embeddings.size()).float()
        masked_embeddings = token_embeddings * mask

        sum_embeddings = masked_embeddings.sum(dim=1)
        sum_mask = mask.sum(dim=1)

        mean_embeddings = sum_embeddings / torch.clamp(sum_mask, min=1e-9)
        embeddings.append(mean_embeddings.cpu().numpy())

    return np.vstack(embeddings)


@torch.no_grad()
def bert_weighted_pooling(texts, max_length=128, batch_size=16):
    """
    Obține reprezentările BERT pentru textele date folosind weighted pooling bazat pe atenție.
    Extrage atențiile din ultimul strat pentru a pondera token embeddings-urile.
    Ține cont de limitările de memorie prin procesarea în batch-uri.
    Ține cont de utilizarea GPU dacă este disponibil.
    Ține cont de tipul de date pentru compatibilitate cu alte modele.
    :param texts: Lista de texte pentru care se obțin reprezentările BERT.
    :param max_length: Lungimea maximă a secvenței de tokeni.
    :param batch_size: Dimensiunea batch-ului pentru procesare.
    :return: Reprezentările BERT ale textelor sub formă de array NumPy.
    """

    embeddings = []

    for i in range(0, len(texts), batch_size):
        batch_texts = texts[i:i + batch_size]

        encoded_input = tokenizer(
            batch_texts,
            padding=True,
            truncation=True,
            max_length=max_length,
            return_tensors='pt'
        )
        encoded_input = {key: value.to(DEVICE) for key, value in encoded_input.items()}

        outputs = model(**encoded_input, output_attentions=True)

        attention = outputs.attentions[-1]
        attention = attention.mean(dim=1)
        attention = attention[:, 0, :]

        attention = attention / attention.sum(dim=1, keepdim=True)

        token_embeddings = outputs.last_hidden_state
        weighted_embeddings = token_embeddings * attention.unsqueeze(-1)
        pooled = weighted_embeddings.sum(dim=1)

        embeddings.append(pooled.cpu().numpy())

    return np.vstack(embeddings)

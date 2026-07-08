import sys
import json
import warnings
import os

os.environ['TF_CPP_MIN_LOG_LEVEL'] = '3'
warnings.filterwarnings("ignore")

from predict_emotion import EmotionPredictor

def main():
    if len(sys.argv) < 2:
        print(json.dumps({"error": "Nu a fost furnizat niciun text."}))
        sys.exit(1)

    text = sys.argv[1]
    models_dir = sys.argv[2] if len(sys.argv) > 2 else "models"

    try:
        predictor = EmotionPredictor(models_dir=models_dir)
        probabilities = predictor.predict(text)

        mapping = {
            'Tristețe': 'sadness',
            'Surpriză': 'surprise',
            'Frică': 'fear',
            'Furie': 'anger',
            'Neutru': 'neutral',
            'Încredere': 'trust',
            'Bucurie': 'joy'
        }

        result = {}
        for emotion_ro, prob in zip(predictor.emotions, probabilities):
            eng_key = mapping[emotion_ro]
            result[eng_key] = round(float(prob), 4)

        print(json.dumps(result))

    except Exception as e:
        print(json.dumps({"error": str(e)}))
        sys.exit(1)

if __name__ == "__main__":
    main()

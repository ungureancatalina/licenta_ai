from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
import uvicorn
import os

from predict_for_node import EmotionPredictor

app = FastAPI(title="Emotion Detection AI")
print("Se încarcă modelul BERT și cele 7 Autoencoder")
predictor = EmotionPredictor()

class TextInput(BaseModel):
    text: str

@app.post("/predict")
def predict_emotion(data: TextInput):
    try:
        if not data.text.strip():
            raise HTTPException(status_code=400, detail="Text gol.")

        probabilities = predictor.predict(data.text)

        emotions_dict = {
            "sadness": float(probabilities[0]),
            "joy": float(probabilities[1]),
            "anger": float(probabilities[2]),
            "fear": float(probabilities[3]),
            "surprise": float(probabilities[4]),
            "trust": float(probabilities[5]),
            "neutral": float(probabilities[6])
        }

        return emotions_dict

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=5000)

import tensorflow as tf
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns
import json

from PIL import Image, ImageOps
from sklearn.metrics import (
    confusion_matrix,
    classification_report
)

IMG_SIZE = 224

# Load trained model
model = tf.keras.models.load_model(
    "models/freshscan_model.keras"
)

with open("models/labels.json") as file:
    classes = json.load(file)

# Load test dataset
test_df = pd.read_csv("results/test.csv")

images = []

for path in test_df["path"]:
    with Image.open(path) as img:
        img = ImageOps.exif_transpose(img)
        img = img.convert("RGB")
        img = img.resize((IMG_SIZE, IMG_SIZE))
        images.append(np.asarray(img))

images = np.array(images, dtype=np.float32)

y_true = test_df["class_id"].to_numpy()

# Generate predictions
probabilities = model.predict(images)
y_pred = np.argmax(probabilities, axis=1)

# Classification report
report = classification_report(
    y_true,
    y_pred,
    labels=range(len(classes)),
    target_names=classes,
    zero_division=0
)

print("\nFreshScan Classification Report")
print(report)

with open("results/classification_report.txt", "w") as file:
    file.write(report)

# Confusion matrix
cm = confusion_matrix(
    y_true,
    y_pred,
    labels=range(len(classes))
)

plt.figure(figsize=(7, 6))

sns.heatmap(
    cm,
    annot=True,
    fmt="d",
    cmap="Greens",
    xticklabels=classes,
    yticklabels=classes
)

plt.title("FreshScan - Confusion Matrix")
plt.xlabel("Predicted Classification")
plt.ylabel("Actual Classification")
plt.tight_layout()

plt.savefig(
    "results/confusion_matrix.png",
    dpi=200
)

plt.close()

# Save individual predictions
test_df["predicted_label"] = [
    classes[i] for i in y_pred
]

test_df["confidence"] = np.max(
    probabilities,
    axis=1
)

test_df["correct"] = y_true == y_pred

test_df.to_csv(
    "results/predictions.csv",
    index=False
)

print("\nEvaluation completed!")
print("Correct predictions:", sum(y_true == y_pred))
print("Total predictions:", len(y_true))
print("Results saved in results/")

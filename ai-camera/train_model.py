
import tensorflow as tf
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import json

from pathlib import Path
from sklearn.model_selection import train_test_split
from sklearn.utils.class_weight import compute_class_weight
from PIL import Image, ImageOps

# Configuration
IMG_SIZE = 224
BATCH_SIZE = 16
EPOCHS = 20
SEED = 42

tf.keras.utils.set_random_seed(SEED)

CLASSES = ["fresh", "overripe", "spoiled"]

Path("models").mkdir(exist_ok=True)
Path("results").mkdir(exist_ok=True)

# Load dataset
df = pd.read_csv("dataset_index.csv")
df["class_id"] = df["label"].map(
    {name: i for i, name in enumerate(CLASSES)}
)

# Split dataset: 70% training, 15% validation, 15% testing
train_df, temp_df = train_test_split(
    df,
    test_size=0.30,
    stratify=df["class_id"],
    random_state=SEED
)

val_df, test_df = train_test_split(
    temp_df,
    test_size=0.50,
    stratify=temp_df["class_id"],
    random_state=SEED
)

train_df.to_csv("results/train.csv", index=False)
val_df.to_csv("results/validation.csv", index=False)
test_df.to_csv("results/test.csv", index=False)

print("\nDataset split:")
print("Training:", len(train_df))
print("Validation:", len(val_df))
print("Testing:", len(test_df))

# Load and resize images
def create_dataset(dataframe, training=False):
    images = []

    for path in dataframe["path"]:
        with Image.open(path) as img:
            img = ImageOps.exif_transpose(img)
            img = img.convert("RGB")
            img = img.resize((IMG_SIZE, IMG_SIZE))
            images.append(np.asarray(img))

    images = np.array(images, dtype=np.float32)
    labels = dataframe["class_id"].to_numpy(
        dtype=np.int32
    )

    dataset = tf.data.Dataset.from_tensor_slices(
        (images, labels)
    )

    if training:
        dataset = dataset.shuffle(
            len(dataframe), seed=SEED
        )

    return dataset.batch(BATCH_SIZE).prefetch(
        tf.data.AUTOTUNE
    )

train_ds = create_dataset(train_df, training=True)
val_ds = create_dataset(val_df)
test_ds = create_dataset(test_df)

# Handle class imbalance
weights = compute_class_weight(
    class_weight="balanced",
    classes=np.arange(len(CLASSES)),
    y=train_df["class_id"].to_numpy()
)

class_weights = {
    i: float(weight)
    for i, weight in enumerate(weights)
}

print("\nClass weights:", class_weights)

# Data augmentation
augmentation = tf.keras.Sequential([
    tf.keras.layers.RandomFlip("horizontal"),
    tf.keras.layers.RandomRotation(0.10),
    tf.keras.layers.RandomZoom(0.10),
    tf.keras.layers.RandomContrast(0.10)
])

# Pretrained MobileNetV2
base_model = tf.keras.applications.MobileNetV2(
    input_shape=(IMG_SIZE, IMG_SIZE, 3),
    include_top=False,
    weights="imagenet"
)

base_model.trainable = False

# Build classification model
inputs = tf.keras.Input(
    shape=(IMG_SIZE, IMG_SIZE, 3)
)

x = augmentation(inputs)

x = tf.keras.layers.Rescaling(
    scale=1.0 / 127.5,
    offset=-1
)(x)

x = base_model(x, training=False)
x = tf.keras.layers.GlobalAveragePooling2D()(x)
x = tf.keras.layers.Dropout(0.30)(x)

outputs = tf.keras.layers.Dense(
    len(CLASSES),
    activation="softmax"
)(x)

model = tf.keras.Model(inputs, outputs)

model.compile(
    optimizer=tf.keras.optimizers.Adam(
        learning_rate=0.001
    ),
    loss="sparse_categorical_crossentropy",
    metrics=["accuracy"]
)

model.summary()

# Training callbacks
callbacks = [
    tf.keras.callbacks.EarlyStopping(
        monitor="val_loss",
        patience=5,
        restore_best_weights=True
    ),
    tf.keras.callbacks.ModelCheckpoint(
        "models/freshscan_best.keras",
        monitor="val_loss",
        save_best_only=True
    ),
    tf.keras.callbacks.CSVLogger(
        "results/training_log.csv"
    )
]

# Train model
print("\nStarting FreshScan model training...")

history = model.fit(
    train_ds,
    validation_data=val_ds,
    epochs=EPOCHS,
    class_weight=class_weights,
    callbacks=callbacks
)

# Save trained model
model = tf.keras.models.load_model(
    "models/freshscan_best.keras"
)

model.save("models/freshscan_model.keras")

with open("models/labels.json", "w") as file:
    json.dump(CLASSES, file)

# Evaluate model
test_loss, test_accuracy = model.evaluate(test_ds)

print("\nTraining completed!")
print(f"Test accuracy: {test_accuracy * 100:.2f}%")
print(f"Test loss: {test_loss:.4f}")

with open("results/test_results.json", "w") as file:
    json.dump({
        "test_accuracy": float(test_accuracy),
        "test_loss": float(test_loss)
    }, file, indent=4)

# Generate training graphs
plt.figure(figsize=(8, 5))
plt.plot(history.history["accuracy"], label="Training")
plt.plot(history.history["val_accuracy"], label="Validation")
plt.title("FreshScan - Model Accuracy")
plt.xlabel("Epoch")
plt.ylabel("Accuracy")
plt.legend()
plt.grid(alpha=0.3)
plt.tight_layout()
plt.savefig("results/accuracy.png", dpi=150)
plt.close()

plt.figure(figsize=(8, 5))
plt.plot(history.history["loss"], label="Training")
plt.plot(history.history["val_loss"], label="Validation")
plt.title("FreshScan - Model Loss")
plt.xlabel("Epoch")
plt.ylabel("Loss")
plt.legend()
plt.grid(alpha=0.3)
plt.tight_layout()
plt.savefig("results/loss.png", dpi=150)
plt.close()

print("\nModel saved in models/")
print("Training evidence saved in results/")


import tensorflow as tf
import numpy as np
from pathlib import Path

MODEL_PATH = "models/freshscan_model.keras"
OUTPUT_PATH = "models/freshscan_model.tflite"
SAVED_MODEL_PATH = "models/deployment_savedmodel"

print("Loading trained FreshScan model...")

original_model = tf.keras.models.load_model(
    MODEL_PATH,
    compile=False
)

# Create an inference-only model
inputs = tf.keras.Input(
    shape=(224, 224, 3),
    dtype=tf.float32
)

x = inputs

for layer in original_model.layers:

    # Skip input and training-only layers
    if isinstance(layer, (
        tf.keras.layers.InputLayer,
        tf.keras.Sequential,
        tf.keras.layers.Dropout
    )):
        print("Skipping:", layer.name)
        continue

    print("Keeping:", layer.name)
    x = layer(x, training=False)

deployment_model = tf.keras.Model(
    inputs=inputs,
    outputs=x
)

# Verify that removing training-only layers
# has not changed the predictions
sample = np.random.default_rng(42).uniform(
    0, 255, (1, 224, 224, 3)
).astype(np.float32)

original_prediction = original_model(
    sample, training=False
).numpy()

deployment_prediction = deployment_model(
    sample, training=False
).numpy()

np.testing.assert_allclose(
    original_prediction,
    deployment_prediction,
    atol=1e-5,
    rtol=1e-5
)

print("\nDeployment model verification passed!")

# Export inference-only model
deployment_model.export(SAVED_MODEL_PATH)

print("\nConverting to TensorFlow Lite...")

converter = tf.lite.TFLiteConverter.from_saved_model(
    SAVED_MODEL_PATH
)

converter.optimizations = [
    tf.lite.Optimize.DEFAULT
]

tflite_model = converter.convert()

Path(OUTPUT_PATH).write_bytes(tflite_model)

print("\nConversion successful!")

# Verify TensorFlow Lite inference
interpreter = tf.lite.Interpreter(
    model_path=OUTPUT_PATH
)

interpreter.allocate_tensors()

input_details = interpreter.get_input_details()
output_details = interpreter.get_output_details()

interpreter.set_tensor(
    input_details[0]["index"],
    sample
)

interpreter.invoke()

prediction = interpreter.get_tensor(
    output_details[0]["index"]
)

print("\nOriginal prediction:", original_prediction)
print("TFLite prediction:", prediction)

print("Maximum prediction difference:",
      np.max(np.abs(original_prediction - prediction)))

print("Input shape:", input_details[0]["shape"])
print("Input type:", input_details[0]["dtype"])
print("Output shape:", output_details[0]["shape"])

print(
    f"\nModel size: "
    f"{Path(OUTPUT_PATH).stat().st_size / 1024**2:.2f} MB"
)

print("\nTensorFlow Lite inference successful!")
print("Saved to:", OUTPUT_PATH)

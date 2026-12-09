
import time
import json
import numpy as np

from pathlib import Path
from PIL import Image
from picamera2 import Picamera2
from ai_edge_litert.interpreter import Interpreter

BASE_DIR = Path(__file__).resolve().parent

MODEL_PATH = BASE_DIR / "models/freshscan_model.tflite"
LABELS_PATH = BASE_DIR / "models/labels.json"

# Load classification labels
with open(LABELS_PATH) as file:
    labels = json.load(file)

# Load AI model
interpreter = Interpreter(
    model_path=str(MODEL_PATH),
    num_threads=4
)

interpreter.allocate_tensors()

input_details = interpreter.get_input_details()
output_details = interpreter.get_output_details()

# Configure Raspberry Pi camera
camera = Picamera2()

config = camera.create_still_configuration(
    main={"size": (640, 480)}
)

camera.configure(config)
camera.start()

print("Starting FreshScan...")
time.sleep(2)

print("Camera ready")
print("Press Ctrl+C to stop")

try:
    while True:

        # Capture image in RGB format
        image = camera.capture_image("main")
        image = image.convert("RGB")

        # Save latest camera image
        image.save(BASE_DIR / "latest_capture.jpg")

        # Prepare image for AI model
        resized = image.resize((224, 224))

        input_data = np.asarray(
            resized, dtype=np.float32
        )

        input_data = np.expand_dims(
            input_data, axis=0
        )

        # Run AI inference
        start = time.perf_counter()

        interpreter.set_tensor(
            input_details[0]["index"],
            input_data
        )

        interpreter.invoke()

        predictions = interpreter.get_tensor(
            output_details[0]["index"]
        )[0]

        inference_time = (
            time.perf_counter() - start
        ) * 1000

        # Get classification
        class_id = int(np.argmax(predictions))
        confidence = float(predictions[class_id])

        if confidence < 0.80:
            status = "uncertain"
            action = "Manual inspection required"
        else:
            status = labels[class_id]

            actions = {
                "fresh": "Keep on shelf",
                "overripe": "Consider discount",
                "spoiled": "Remove from shelf"
            }

            action = actions[status]

        # Display results
        print("\n-----------------------------")
        print("FreshScan Detection")
        print("-----------------------------")
        print("Fruit: Banana (assumed)")
        print("Status:", status.upper())
        print(f"Confidence: {confidence * 100:.2f}%")
        print("Action:", action)
        print(f"Inference: {inference_time:.1f} ms")

        # Save result for future dashboard integration
        result = {
            "fruit": "banana",
            "status": status,
            "confidence": round(confidence * 100, 2),
            "action": action,
            "timestamp": time.strftime(
                "%Y-%m-%d %H:%M:%S"
            )
        }

        with open(BASE_DIR / "latest_result.json", "w") as file:
            json.dump(result, file, indent=4)

        time.sleep(3)

except KeyboardInterrupt:
    print("\nFreshScan stopped")

finally:
    camera.stop()
    camera.close()

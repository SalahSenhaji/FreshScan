
import time
import json
import numpy as np

from pathlib import Path
from datetime import datetime, timezone
from urllib.request import Request, urlopen
from urllib.error import HTTPError

from picamera2 import Picamera2
from ai_edge_litert.interpreter import Interpreter
from qr_detection import detect_location

BASE_DIR = Path(__file__).resolve().parent

API_URL = (
    "https://freshscanapi-fsdfbeg9ancka8ff."
    "norwayeast-01.azurewebsites.net/api/inspections"
)

CAMERA_ID = 1

CLASSIFICATIONS = {
    "fresh": "Good",
    "overripe": "Medium",
    "spoiled": "Bad"
}

ACTIONS = {
    "fresh": "Keep on shelf",
    "overripe": "Consider discount",
    "spoiled": "Remove from shelf"
}

with open(BASE_DIR / "models/labels.json") as file:
    labels = json.load(file)

interpreter = Interpreter(
    model_path=str(
        BASE_DIR / "models/freshscan_model.tflite"
    ),
    num_threads=4
)

interpreter.allocate_tensors()

input_details = interpreter.get_input_details()
output_details = interpreter.get_output_details()

last_sent = {}
last_attempt = {}


def classify_banana(image):
    image = image.convert("RGB").resize((224, 224))

    data = np.asarray(image, dtype=np.float32)
    data = np.expand_dims(data, axis=0)

    interpreter.set_tensor(
        input_details[0]["index"], data
    )

    interpreter.invoke()

    predictions = interpreter.get_tensor(
        output_details[0]["index"]
    )[0]

    class_id = int(np.argmax(predictions))

    return labels[class_id], float(predictions[class_id])


def send_to_azure(zone_id, status, confidence):

    payload = {
        "zone_id": zone_id,
        "camera_id": CAMERA_ID,
        "classification": CLASSIFICATIONS[status],
        "confidence_score": round(confidence, 3)
    }

    request = Request(
        API_URL,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST"
    )

    try:
        with urlopen(request, timeout=10) as response:
            result = response.read().decode("utf-8")

            print("Azure response:", response.status)
            print(result)

            return response.status == 201

    except HTTPError as error:
        print("Azure HTTP error:", error.code)
        print(error.read().decode("utf-8"))
        return False

    except Exception as error:
        print("Connection error:", error)
        return False


camera = Picamera2()

camera.configure(
    camera.create_still_configuration(
        main={"size": (1280, 960)}
    )
)

camera.start()
time.sleep(2)

print("\nFreshScan Live System Started")
print("Show a banana and its location QR code")
print("Press Ctrl+C to stop")

try:
    while True:

        image = camera.capture_image("main")

        location, zone_id = detect_location(image)

        if location is None:
            print("Waiting for valid location QR code")
            time.sleep(1)
            continue

        status, confidence = classify_banana(image)

        print("\n-----------------------------")
        print("FreshScan Inspection")
        print("-----------------------------")
        print("Fruit: Banana")
        print("Location:", location)
        print("Zone ID:", zone_id)
        print("Status:", status.upper())
        print(f"Confidence: {confidence * 100:.2f}%")
        print("Action:", ACTIONS[status])

        result = {
            "fruit": "banana",
            "location": location,
            "zone_id": zone_id,
            "camera_id": CAMERA_ID,
            "status": status,
            "confidence": round(confidence * 100, 2),
            "action": ACTIONS[status],
            "timestamp": datetime.now(
                timezone.utc
            ).isoformat()
        }

        with open(BASE_DIR / "latest_result.json", "w") as file:
            json.dump(result, file, indent=4)

        image.save(BASE_DIR / "latest_capture.jpg")

        if last_sent.get(zone_id) == status:
            print("Unchanged status - submission skipped")

        elif time.monotonic() - last_attempt.get(
            zone_id, -100
        ) < 10:
            print("Waiting before next API attempt")

        else:
            last_attempt[zone_id] = time.monotonic()

            print("Sending inspection to Azure...")

            if send_to_azure(
                zone_id, status, confidence
            ):
                last_sent[zone_id] = status
                print("Inspection successfully uploaded")
            else:
                print("Inspection upload failed")

        time.sleep(3)

except KeyboardInterrupt:
    print("\nFreshScan stopped")

finally:
    camera.stop()
    camera.close()

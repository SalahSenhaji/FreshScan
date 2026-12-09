
import cv2
import time
import numpy as np

from picamera2 import Picamera2

LOCATIONS = {
    "A1": 1,
    "A2": 2,
    "B1": 3,
    "B2": 4
}

detector = cv2.QRCodeDetector()


def detect_location(image):
    rgb = np.asarray(image.convert("RGB"))

    gray = cv2.cvtColor(
        rgb, cv2.COLOR_RGB2GRAY
    )

    data, points, _ = detector.detectAndDecode(gray)

    location = data.strip().upper()

    if location in LOCATIONS:
        return location, LOCATIONS[location]

    return None, None


if __name__ == "__main__":

    camera = Picamera2()

    camera.configure(
        camera.create_still_configuration(
            main={"size": (1280, 960)}
        )
    )

    camera.start()
    time.sleep(2)

    print("FreshScan QR Recognition Started")
    print("Show a location QR code")
    print("Press Ctrl+C to stop")

    try:
        while True:

            image = camera.capture_image("main")

            location, zone_id = detect_location(image)

            if location:
                print(
                    f"Location: {location} | "
                    f"Zone ID: {zone_id}"
                )
            else:
                print("No valid QR code detected")

            time.sleep(1)

    except KeyboardInterrupt:
        print("QR recognition stopped")

    finally:
        camera.stop()
        camera.close()

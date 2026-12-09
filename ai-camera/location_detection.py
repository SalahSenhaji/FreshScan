
import time
import re
import pytesseract

from PIL import ImageOps, ImageEnhance
from picamera2 import Picamera2

LOCATIONS = {
    "A1": 1,
    "A2": 2,
    "B1": 3,
    "B2": 4
}


def detect_location(image):
    gray = ImageOps.grayscale(image)

    gray = ImageEnhance.Contrast(gray).enhance(2)

    gray = gray.resize(
        (gray.width * 2, gray.height * 2)
    )

    config = (
        "--psm 11 "
        "-c tessedit_char_whitelist=AB12"
    )

    text = pytesseract.image_to_string(
        gray, config=config
    )

    cleaned = re.sub(r"\s+", "", text.upper())

    matches = set(
        re.findall(r"[AB][12]", cleaned)
    )

    if len(matches) == 1:
        location = matches.pop()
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

    print("FreshScan Location Recognition")
    print("Press Ctrl+C to stop")

    try:
        while True:
            image = camera.capture_image("main")

            image.save("location_capture.jpg")

            location, zone_id = detect_location(image)

            if location:
                print(
                    f"Location: {location} | "
                    f"Zone ID: {zone_id}"
                )
            else:
                print("Location not recognised")

            time.sleep(2)

    except KeyboardInterrupt:
        print("Location recognition stopped")

    finally:
        camera.stop()
        camera.close()

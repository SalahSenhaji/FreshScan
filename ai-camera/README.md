# FreshScan – AI Camera System

## Overview

The AI camera system is a component of FreshScan, a smart fruit quality monitoring solution designed to help supermarkets reduce food waste and improve inventory management.

The prototype focuses on bananas as a proof of concept, with the potential to support additional fruit types in future development.

## Features

- Automated banana quality classification.
- Real-time image capture using a Raspberry Pi camera.
- QR-based shelf location identification.
- Local AI inference using TensorFlow Lite.
- Integration with the Azure backend API.
- Inspection results available through the manager dashboard.
- Employee tasks generated through backend alert logic.
- Duplicate inspection submission prevention during a running session.

## Technologies

- Python
- TensorFlow and Keras
- MobileNetV2
- TensorFlow Lite / LiteRT
- OpenCV
- NumPy
- Picamera2
- Raspberry Pi 4
- OV5647 Camera Module
- Azure REST API

## Quality Classification

| AI classification | Backend value | Intended action |
|---|---|---|
| Fresh | Good | Keep on shelf |
| Overripe | Medium | Consider moving to discount |
| Spoiled | Bad | Remove from shelf |

## Dataset and Model Training

The dataset consists of 235 images, including manually collected photographs and externally sourced images.

- Fresh: 50 images
- Overripe: 94 images
- Spoiled: 91 images

The dataset was divided into 164 training, 35 validation and 36 testing images.

MobileNetV2 was used for transfer learning. The model was trained for 20 epochs and subsequently converted into a lightweight TensorFlow Lite model of approximately 2.4 MB for deployment on the Raspberry Pi.

## Shelf Location Recognition

OCR was initially investigated as a method for recognising handwritten shelf labels. However, testing revealed inconsistent recognition results.

QR code recognition was therefore implemented as a more reliable alternative.

| Physical location | Zone ID | Backend zone |
|---|---|---|
| A1 | 1 | B-01 |
| A2 | 2 | B-02 |
| B1 | 3 | B-03 |
| B2 | 4 | B-04 |

## System Architecture

Raspberry Pi Camera → Image Classification and QR Recognition → Azure API → Database → Manager Dashboard and Employee App

The camera captures an image, identifies the shelf location, classifies the banana quality and submits the inspection result to the backend.

## Raspberry Pi Installation

The deployment was tested on a Raspberry Pi 4 running Raspberry Pi OS with Python 3.13.

Install the required system packages:

```bash
sudo apt install python3-venv python3-picamera2 python3-opencv -y
```

Navigate to the AI camera directory and create a virtual environment:

```bash
python3 -m venv --system-site-packages .venv
source .venv/bin/activate
```

Install the deployment dependencies:

```bash
python -m pip install -r requirements.txt
```

Run the live inspection system:

```bash
python freshscan_live.py
```

Ensure that the camera is connected, internet access is available, the backend is operational and a valid QR code is visible alongside the banana.

## Project Files

| File | Purpose |
|---|---|
| prepare_dataset.py | Dataset preparation |
| train_model.py | AI model training |
| evaluate_model.py | Model performance evaluation |
| export_model.py | TensorFlow Lite conversion |
| camera_detection.py | Initial physical camera classification |
| location_detection.py | Experimental OCR implementation |
| qr_detection.py | QR-based location recognition |
| freshscan_live.py | Final integrated AI camera implementation |
| models/ | Deployment model and classification labels |
| results/ | Model evaluation evidence |

## Validation

The original trained model achieved 100% accuracy on the internal test split of 36 images. Physical camera testing, QR recognition and successful API submissions were also performed.

The internal test accuracy should not be interpreted as guaranteed real-world accuracy due to the limited dataset size and possible similarities between training and testing images.

## Current Limitations

- The prototype currently supports banana classification.
- QR recognition depends on visibility, lighting and camera positioning.
- The system assumes a banana is present in the captured image.
- Classification accuracy may vary under unfamiliar conditions.
- Duplicate submission prevention resets when the program restarts.
- Internet connectivity is required for backend synchronisation.
- Visual classification does not establish whether fruit is safe to consume.

## Future Improvements

- Support additional fruit types.
- Expand and diversify the training dataset.
- Implement fruit presence and object detection.
- Improve camera positioning and lighting consistency.
- Introduce persistent duplicate prevention and offline synchronisation.

## Dataset Attribution

External dataset attribution and licensing information are provided in the accompanying RawRipe documentation and source files.

The complete training dataset is not included in this repository. Additional training dependencies and dataset preparation are required to reproduce model training.

Developed as part of the FreshScan group project at Fontys ICT.
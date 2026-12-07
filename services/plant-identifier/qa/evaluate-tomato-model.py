"""Offline comparison of a tomato-specific head over frozen MobileNetV2 features."""

import argparse
from collections import Counter
from io import BytesIO
import json
from pathlib import Path
import tarfile

import numpy as np
import onnx
import onnxruntime as ort
from onnx import helper, TensorProto
from PIL import Image, ImageOps
from scipy.fft import dctn
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import normalize

PLANTDOC_CLASSES = {
    "Tomato Early blight leaf": "early",
    "Tomato Septoria leaf spot": "septoria",
    "Tomato leaf bacterial spot": "bacterial",
    "Tomato leaf": "other",
    "Tomato leaf late blight": "other",
    "Tomato leaf mosaic virus": "other",
    "Tomato leaf yellow virus": "other",
    "Tomato mold leaf": "other",
    "Tomato two spotted spider mites leaf": "other",
}
EXTENSION_CLASSES = {
    "earlyblight": "early", "septoria": "septoria", "bacterialspot": "bacterial",
    "lateblight": "other", "fleabeetles": "other", "bacterialspeck": "other",
}
MIN_SCORE = 0.80
MIN_MARGIN = 0.40
MAX_DUPLICATE_DISTANCE = 8


def plantdoc(archive):
    data = {"train": [], "test": []}
    with tarfile.open(archive, "r:gz") as bundle:
        for member in bundle:
            parts = Path(member.name).parts
            if len(parts) != 4 or not member.isfile():
                continue
            _, split, crop_class, name = parts
            if split not in data or crop_class not in PLANTDOC_CLASSES:
                continue
            data[split].append((name, PLANTDOC_CLASSES[crop_class], bundle.extractfile(member).read()))
    return data


def extension(directory):
    return [(file.name, label, file.read_bytes())
            for file in sorted(directory.glob("*.jpg"))
            for prefix, label in EXTENSION_CLASSES.items()
            if file.name.startswith(prefix)]


def image_from(raw):
    with Image.open(BytesIO(raw)) as image:
        return ImageOps.exif_transpose(image).convert("RGB")


def image_hash(image):
    gray = np.asarray(image.convert("L").resize((32, 32), Image.Resampling.LANCZOS))
    coeffs = dctn(gray.astype(np.float32), norm="ortho")[:8, :8].flatten()[1:]
    bits = coeffs > np.median(coeffs)
    return int.from_bytes(np.packbits(bits).tobytes(), "big")


def unique_examples(samples, excluded=()):
    hashes = list(excluded)
    unique = []
    rejected = Counter()
    for name, label, raw in samples:
        try:
            image = image_from(raw)
        except (OSError, ValueError):
            rejected["unreadable"] += 1
            continue
        if min(image.size) < 120:
            rejected["small"] += 1
            continue
        current = image_hash(image)
        if any((current ^ prior).bit_count() <= MAX_DUPLICATE_DISTANCE for prior in hashes):
            rejected["near_duplicate"] += 1
            continue
        hashes.append(current)
        unique.append((name, label, raw))
    return unique, hashes, dict(rejected)


def embedding_session(weights):
    model = onnx.load(weights)
    # Tensor 464 is the global-average-pool output of ONNX Model Zoo mobilenetv2-12.
    model.graph.ClearField("output")
    model.graph.output.append(helper.make_tensor_value_info("464", TensorProto.FLOAT, ["batch_size", 1280, 1, 1]))
    options = ort.SessionOptions()
    options.intra_op_num_threads = 4
    options.inter_op_num_threads = 1
    return ort.InferenceSession(model.SerializeToString(), options, providers=["CPUExecutionProvider"])


def vectors(session, samples):
    mean = np.asarray([.485, .456, .406], dtype=np.float32)
    std = np.asarray([.229, .224, .225], dtype=np.float32)
    tensors = []
    for _, _, raw in samples:
        image = ImageOps.fit(image_from(raw), (224, 224), Image.Resampling.BILINEAR)
        rgb = np.asarray(image, dtype=np.float32) / 255
        tensors.append(((rgb - mean) / std).transpose(2, 0, 1))
    features = []
    for offset in range(0, len(tensors), 12):
        batch = np.stack(tensors[offset:offset + 12])
        features.append(session.run(["464"], {"input": batch})[0].reshape(len(batch), -1))
    return normalize(np.concatenate(features)) * 10


def evaluate(model, features, samples):
    probabilities = model.predict_proba(features)
    rows = []
    for (name, label, _), scores in zip(samples, probabilities, strict=True):
        second, first = np.argsort(scores)[-2:]
        top = model.classes_[first].item()
        accepted = (top != "other" and scores[first] >= MIN_SCORE
                    and scores[first] - scores[second] >= MIN_MARGIN)
        rows.append({"image": name, "label": label, "top": top, "accepted": bool(accepted)})
    named = [row for row in rows if row["accepted"]]
    summary = {
        "photos": dict(Counter(row["label"] for row in rows)),
        "forced_correct": sum(row["top"] == row["label"] for row in rows),
        "named_correct": sum(row["top"] == row["label"] for row in named),
        "named_wrong": sum(row["top"] != row["label"] for row in named),
        "named_on_control": sum(row["label"] == "other" for row in named),
        "no_named_result": len(rows) - len(named),
    }
    return {"summary": summary, "predictions": rows}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("weights", type=Path)
    parser.add_argument("extension_images", type=Path)
    args = parser.parse_args()
    data = plantdoc(args.archive)
    field, field_hashes, field_skips = unique_examples(extension(args.extension_images))
    test, test_hashes, test_skips = unique_examples(data["test"], field_hashes)
    train, _, train_skips = unique_examples(data["train"], test_hashes)
    if not all((train, test, field)):
        parser.error("expected usable photos in the PlantDoc training and test sets and the Extension directory")
    model_session = embedding_session(args.weights)
    model = LogisticRegression(class_weight="balanced", max_iter=1200)
    model.fit(vectors(model_session, train), [label for _, label, _ in train])
    print(json.dumps({
        "training_counts": dict(Counter(label for _, label, _ in train)),
        "skips": {"training": train_skips, "plantdoc_test": test_skips, "extension": field_skips},
        "plantdoc_test": evaluate(model, vectors(model_session, test), test),
        "extension_test": evaluate(model, vectors(model_session, field), field),
    }, indent=2))


if __name__ == "__main__":
    main()

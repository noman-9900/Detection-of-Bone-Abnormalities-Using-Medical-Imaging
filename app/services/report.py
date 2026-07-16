def generate_report(label, confidence):
    return {
        "diagnosis": label,
        "confidence": round(confidence * 100, 2),
        "description": f"AI detected {label} with high confidence."
    }
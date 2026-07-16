import pydicom
import cv2

def dicom_to_image(path):
    dicom = pydicom.dcmread(path)
    img = dicom.pixel_array

    img = cv2.normalize(img, None, 0, 255, cv2.NORM_MINMAX)
    img = img.astype("uint8")

    out_path = path.replace(".dcm", ".jpg")
    cv2.imwrite(out_path, img)

    return out_path
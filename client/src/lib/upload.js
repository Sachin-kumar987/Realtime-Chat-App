import axios from "axios";
import { useAppStore } from "../store/index.js";

const upload = async (file, uploadTargetId) => {
  const {
    setUploadProgress,
    setUploadFileName,
    setUploadTargetId,
  } = useAppStore.getState();

  setUploadTargetId(uploadTargetId);
  setUploadFileName(file.name);

  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET); // Your unsigned preset
  formData.append("cloud_name", import.meta.env.VITE_CLOUDINARY_CLOUD_NAME); // Optional

  return new Promise((resolve, reject) => {
    axios
      .post(`https://api.cloudinary.com/v1_1/${import.meta.env.VITE_CLOUDINARY_CLOUD_NAME}/image/upload`, formData, {
        onUploadProgress: (progressEvent) => {
          const progress = (progressEvent.loaded / progressEvent.total) * 100;
          setUploadProgress(progress);
        },
      })
      .then((res) => {
        setUploadProgress(0);
        setUploadTargetId(undefined);
        setUploadFileName(undefined);
        resolve(res.data.secure_url);
      })
      .catch((err) => {
        setUploadProgress(0);
        reject("Cloudinary upload failed: " + err.message);
      });
  });
};

export default upload;

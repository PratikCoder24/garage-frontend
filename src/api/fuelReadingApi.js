import axiosInstance from './axiosInstance';

export const getFuelReadings = (jobCardId) =>
    axiosInstance.get(`fuel-reading/${jobCardId}`);

export const saveInReading = (jobCardId,data) => {
    return axiosInstance.post(`fuel-reading/${jobCardId}/in`, data);
}

export const analyzeFuelImage = (image) => {
    const formData = new FormData();
    formData.append('image', image);

    return axiosInstance.post(`fuel-reading/analyze-image`,
         formData,
         {
            headers: {
                "Content-Type": "multipart/form-data",
            },
        }
        
    );
}
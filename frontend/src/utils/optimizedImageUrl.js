const cloudinaryUploadPath = /^(https?:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)/;

export const optimizedImageUrl = (imageUrl, width) => {
  if (typeof imageUrl !== 'string' || !Number.isInteger(width) || width < 1) {
    return imageUrl;
  }

  return imageUrl.replace(
    cloudinaryUploadPath,
    `$1f_auto,q_auto,w_${width},c_limit/`
  );
};

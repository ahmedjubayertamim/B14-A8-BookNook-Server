
const IMGBB_API_KEY = process.env.IMGBB_API_KEY;

export const uploadBookImage = async (req, res) => {
  try {
    if (!IMGBB_API_KEY) {
      return res.status(500).json({
        success: false,
        message: "Image upload configuration is missing.",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select a book image.",
      });
    }

    const formData = new FormData();

    formData.append(
      "image",
      req.file.buffer.toString("base64")
    );

    const response = await fetch(
      `https://api.imgbb.com/1/upload?key=${encodeURIComponent(IMGBB_API_KEY)}`,
      {
        method: "POST",
        body: formData,
      }
    );

    const result = await response.json();

    if (!response.ok || !result.success) {
      console.error("ImgBB upload failed:", result);

      return res.status(502).json({
        success: false,
        message: "Failed to upload image to ImgBB.",
      });
    }

    return res.status(201).json({
      success: true,
      message: "Book image uploaded successfully.",
      data: {
        imageUrl: result.data.url,
        displayUrl: result.data.display_url,
      },
    });

  } catch (error) {
    console.error("Image upload error:", error);

    return res.status(500).json({
      success: false,
      message: "Image upload failed.",
    });
  }
};

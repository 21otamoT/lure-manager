import { createWorker } from "tesseract.js";

export type OCRResult = {
  text: string;
  confidence: number;
};

export async function readPackage(image: File): Promise<OCRResult> {
  const worker = await createWorker(["eng", "jpn"]);
  const imageUrl = URL.createObjectURL(image);
  try {
    const result = await worker.recognize(imageUrl);
    return {
      text: result.data.text,
      confidence: result.data.confidence,
    };
  } catch (error) {
    console.error("Error occurred while reading package:", error);
    throw new Error("Failed to read package", { cause: error });
  } finally {
    URL.revokeObjectURL(imageUrl);
    await worker.terminate();
  }
}

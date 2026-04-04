 "use server";

import mammoth from "mammoth";
import pdf from "pdf-parse";

export async function processFile(formData: FormData) {
  const file = formData.get("file") as File;
  if (!file) return { error: "No file provided" };

  try {
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    if (file.name.endsWith(".docx")) {
      const result = await mammoth.extractRawText({ buffer });
      return { text: result.value, name: file.name };
    } 

    if (file.name.endsWith(".pdf")) {
      const data = await pdf(buffer);
      return { text: data.text, name: file.name };
    }

    if (file.name.endsWith(".txt")) {
      return { text: buffer.toString("utf-8"), name: file.name };
    }

    return { error: "Format not supported" };
  } catch (err) {
    return { error: "Failed to process file" };
  }
}
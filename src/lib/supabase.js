import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SECRET_KEY;

const bucketName = process.env.SUPABASE_STORAGE_BUCKET;

if (!supabaseUrl || !supabaseKey || !bucketName) {
  throw new Error(
    "Missing SUPABASE_URL, SUPABASE_SECRET_KEY, or SUPABASE_STORAGE_BUCKET."
  );
}

export const supabase = createClient(supabaseUrl, supabaseKey);

export const storageBucket = bucketName;
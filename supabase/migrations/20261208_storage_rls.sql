-- Allow authenticated users to upload and replace files in marketing-assets bucket
CREATE POLICY "Authenticated users can upload marketing assets"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'marketing-assets');

CREATE POLICY "Authenticated users can update marketing assets"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'marketing-assets');

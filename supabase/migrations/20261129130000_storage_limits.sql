-- Aikido "Unrestricted File Upload" / "Uncontrolled Resource Consumption": storage only accepts images, max 10 MB.
update storage.buckets
set allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'],
    file_size_limit = 10485760
where id in ('pieces', 'briefs');

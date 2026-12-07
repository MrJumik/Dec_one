-- Rename the two logical candidate bases. Stable UUIDs stay unchanged, but the
-- slugs become the user-facing names: `dec_1` (Dec 1) and `mass` (Mass).
-- Existing candidates, vacancies and grants keep working because the UUID
-- foreign keys are not touched; only slugs and slug arrays are rewritten.
UPDATE public.candidate_bases
SET slug = 'dec_1',
    name = 'Dec 1',
    description = 'BU, RnD and Eng hiring',
    sort_order = 1,
    updated_at = now()
WHERE slug = 'rd_business_units';

UPDATE public.candidate_bases
SET name = 'Dec 1',
    description = 'BU, RnD and Eng hiring',
    sort_order = 1,
    updated_at = now()
WHERE slug = 'dec_1';

UPDATE public.candidate_bases
SET slug = 'mass',
    name = 'Mass',
    description = 'Mass hiring',
    sort_order = 2,
    updated_at = now()
WHERE slug = 'mass_hiring';

UPDATE public.candidate_bases
SET name = 'Mass',
    description = 'Mass hiring',
    sort_order = 2,
    updated_at = now()
WHERE slug = 'mass';

UPDATE public.users
SET allowed_base_ids = array_replace(allowed_base_ids, 'rd_business_units', 'dec_1')
WHERE allowed_base_ids @> ARRAY['rd_business_units'];

UPDATE public.users
SET allowed_base_ids = array_replace(allowed_base_ids, 'mass_hiring', 'mass')
WHERE allowed_base_ids @> ARRAY['mass_hiring'];

-- Bilingual candidate names: persisted English transliteration and source flag.
-- This is a forward-only migration; earlier migrations are intentionally untouched.

ALTER TABLE public.candidates
  ADD COLUMN IF NOT EXISTS full_name_en TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS full_name_en_source TEXT NOT NULL DEFAULT 'auto';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'candidates_full_name_en_source_check'
      AND conrelid = 'public.candidates'::regclass
  ) THEN
    ALTER TABLE public.candidates
      ADD CONSTRAINT candidates_full_name_en_source_check
      CHECK (full_name_en_source IN ('auto', 'manual'));
  END IF;
END $$;

-- One-off backfill helper implementing Cabinet of Ministers Resolution No. 55.
-- The application keeps the canonical transliteration logic; this function only
-- fills names that existed before the bilingual columns were introduced.
CREATE OR REPLACE FUNCTION public._backfill_transliterate_candidate_name(p_value TEXT)
RETURNS TEXT
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  v_input          TEXT := regexp_replace(btrim(coalesce(p_value, '')), '\s+', ' ', 'g');
  v_result         TEXT := '';
  v_char           TEXT;
  v_lower          TEXT;
  v_next_lower     TEXT;
  v_replacement    TEXT;
  v_at_word_start  BOOLEAN := false;
  v_previous_letter BOOLEAN := false;
  i                INTEGER := 1;
BEGIN
  WHILE i <= char_length(v_input) LOOP
    v_char := substring(v_input FROM i FOR 1);
    v_lower := lower(v_char);

    IF v_lower IN ('ь', 'ъ', '''', '’', '`') THEN
      i := i + 1;
      CONTINUE;
    END IF;

    IF v_lower = ' ' OR v_lower = '-' THEN
      v_result := v_result || v_char;
      v_previous_letter := false;
      i := i + 1;
      CONTINUE;
    END IF;

    v_at_word_start := NOT v_previous_letter;
    v_next_lower := lower(substring(v_input FROM i + 1 FOR 1));

    v_replacement := CASE v_lower
      WHEN 'а' THEN 'a'
      WHEN 'б' THEN 'b'
      WHEN 'в' THEN 'v'
      WHEN 'г' THEN 'h'
      WHEN 'ґ' THEN 'g'
      WHEN 'д' THEN 'd'
      WHEN 'е' THEN 'e'
      WHEN 'ж' THEN 'zh'
      WHEN 'з' THEN CASE WHEN v_next_lower = 'г' THEN 'zgh' ELSE 'z' END
      WHEN 'и' THEN 'y'
      WHEN 'і' THEN 'i'
      WHEN 'ї' THEN CASE WHEN v_at_word_start THEN 'yi' ELSE 'i' END
      WHEN 'й' THEN CASE WHEN v_at_word_start THEN 'y' ELSE 'i' END
      WHEN 'к' THEN 'k'
      WHEN 'л' THEN 'l'
      WHEN 'м' THEN 'm'
      WHEN 'н' THEN 'n'
      WHEN 'о' THEN 'o'
      WHEN 'п' THEN 'p'
      WHEN 'р' THEN 'r'
      WHEN 'с' THEN 's'
      WHEN 'т' THEN 't'
      WHEN 'у' THEN 'u'
      WHEN 'ф' THEN 'f'
      WHEN 'х' THEN 'kh'
      WHEN 'ц' THEN 'ts'
      WHEN 'ч' THEN 'ch'
      WHEN 'ш' THEN 'sh'
      WHEN 'щ' THEN 'shch'
      WHEN 'є' THEN CASE WHEN v_at_word_start THEN 'ye' ELSE 'ie' END
      WHEN 'ю' THEN CASE WHEN v_at_word_start THEN 'yu' ELSE 'iu' END
      WHEN 'я' THEN CASE WHEN v_at_word_start THEN 'ya' ELSE 'ia' END
      ELSE NULL
    END;

    IF v_lower = 'з' AND v_next_lower = 'г' THEN
      i := i + 1;
    ELSIF v_replacement IS NULL THEN
      IF v_lower ~ '^[а-яёґєії]$' THEN
        v_replacement := '';
      ELSE
        v_replacement := v_char;
      END IF;
    END IF;

    IF v_at_word_start OR v_char = upper(v_char) THEN
      v_replacement := initcap(lower(v_replacement));
    END IF;

    v_result := v_result || v_replacement;
    v_previous_letter := true;
    i := i + 1;
  END LOOP;

  RETURN btrim(v_result);
END $$;

UPDATE public.candidates
   SET full_name_en = public._backfill_transliterate_candidate_name(
         trim(coalesce(first_name, '') || ' ' || coalesce(last_name, ''))
       ),
       full_name_en_source = 'auto'
 WHERE full_name_en IS NULL OR btrim(full_name_en) = '';

DROP FUNCTION public._backfill_transliterate_candidate_name(TEXT);

ALTER TABLE public.candidates
  ALTER COLUMN full_name_en SET NOT NULL,
  ALTER COLUMN full_name_en_source SET NOT NULL;

CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS idx_candidates_full_name_en_trgm
  ON public.candidates USING gin (full_name_en gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_candidates_first_name_trgm
  ON public.candidates USING gin (first_name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_candidates_last_name_trgm
  ON public.candidates USING gin (last_name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_candidates_ukrainian_full_name_trgm
  ON public.candidates USING gin ((first_name || ' ' || last_name) gin_trgm_ops);

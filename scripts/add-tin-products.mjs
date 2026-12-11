// Carga puntual de las versiones en lata. Sin --apply no escribe nada.
// Se ejecuta desde el checkout que tiene node_modules y .env.local.
import path from 'node:path'
import { createRequire } from 'node:module'
import { randomUUID } from 'node:crypto'

const require = createRequire(path.resolve('package.json'))
const { createClient } = require('@supabase/supabase-js')
const sharp = require('sharp')

process.loadEnvFile('.env.local')
const { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key } = process.env
if (!url || !key) throw new Error('Missing Supabase URL or service role key')
const supabase = createClient(url, key, { auth: { persistSession: false } })

const apply = process.argv.includes('--apply')
const photosDir = process.argv[2]
const BUCKET = 'product-images'
const TIN_COST = 90

// keep: posiciones de las fotos actuales donde no aparece la caja
const items = [
  { slug: 'quien-soy-edicion-personas-de-la-biblia', photos: ['IMG_2120@4x.jpg', 'IMG_2122@4x.jpg'], keep: [2] },
  { slug: 'luz-biblia-accion', photos: ['IMG_2125@4x.jpg'], keep: [4] },
  { slug: 'recuerdas-didactico-la-reina-ester', photos: ['IMG_2136@4x.jpg'], keep: [] },
  { slug: 'recuerdas-el-rey-david', photos: ['IMG_2141@4x.jpg'], keep: [] },
]

const check = ({ data, error }) => {
  if (error) throw new Error(error.message)
  return data
}

for (const item of items) {
  const source = check(await supabase.from('products').select('*, media:product_media(*)').eq('slug', item.slug).single())
  const { id: _id, created_at: _created, updated_at: _updated, media, ...fields } = source
  const slug = `${item.slug}-lata`
  if (check(await supabase.from('products').select('id').eq('slug', slug).maybeSingle())) {
    console.log(`skip (already exists): ${slug}`)
    continue
  }

  const files = []
  for (const photo of item.photos) {
    const body = await sharp(path.join(photosDir, photo)).resize(1600, 1600, { fit: 'inside' }).webp({ quality: 85 }).toBuffer()
    files.push({ body, alt: null })
  }
  // Las fotos conservadas se copian: así borrar en un producto no rompe el otro
  for (const position of item.keep) {
    const row = media.find((m) => m.position === position && m.type === 'image')
    if (!row) throw new Error(`No photo at position ${position} in ${item.slug}`)
    const response = await fetch(row.url)
    if (!response.ok) throw new Error(`Download failed: ${response.status}`)
    files.push({ body: Buffer.from(await response.arrayBuffer()), alt: row.alt })
  }

  const row = { ...fields, name: `${fields.name} (Lata)`, slug, price: Number(fields.price) + TIN_COST, image_url: null }
  console.log(`${row.name} | ${source.price} -> ${row.price} | stock ${row.stock} | featured ${row.featured} | photos ${files.length}`)
  if (!apply) continue

  // Se crea archivado y se publica recién con las fotos cargadas
  const created = check(await supabase.from('products').insert({ ...row, is_active: false }).select('id').single())
  const rows = []
  for (const [position, file] of files.entries()) {
    const objectPath = `products/${created.id}/${randomUUID()}.webp`
    check(await supabase.storage.from(BUCKET).upload(objectPath, file.body, { contentType: 'image/webp', cacheControl: '31536000' }))
    rows.push({ product_id: created.id, type: 'image', url: supabase.storage.from(BUCKET).getPublicUrl(objectPath).data.publicUrl, alt: file.alt, position })
  }
  check(await supabase.from('product_media').insert(rows))
  check(await supabase.from('products').update({ image_url: rows[0].url, is_active: fields.is_active }).eq('id', created.id))
}

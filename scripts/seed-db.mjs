import { createClient } from '@supabase/supabase-js'
import fs from 'node:fs'
import path from 'node:path'

// Cargar variables de entorno desde .env.local o .env si existen
function loadEnv() {
  const envFiles = ['.env.local', '.env']
  for (const file of envFiles) {
    const fullPath = path.resolve(process.cwd(), file)
    if (fs.existsSync(fullPath)) {
      const content = fs.readFileSync(fullPath, 'utf8')
      content.split('\n').forEach(line => {
        const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/)
        if (match) {
          const key = match[1]
          let value = match[2] || ''
          if (value.startsWith('"') && value.endsWith('"')) {
            value = value.slice(1, -1)
          } else if (value.startsWith("'") && value.endsWith("'")) {
            value = value.slice(1, -1)
          }
          if (!process.env[key]) {
            process.env[key] = value.trim()
          }
        }
      })
      break
    }
  }
}

loadEnv()

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY

const supabaseKey = serviceRoleKey || anonKey

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Error: No se encontraron las variables de entorno de Supabase.')
  console.error('Por favor asegúrate de tener NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY o SUPABASE_SERVICE_ROLE_KEY en tu archivo .env.local')
  console.error('O bien ejecuta el script SQL "supabase/seed.sql" directamente en el SQL Editor de Supabase.')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  }
})

const products = [
  {
    name: 'Luz, Biblia, Acción',
    description: 'Un juego para reír y divertirse en donde todos juegan, trabajando en equipo a la vez que aprenden más sobre las historias de la Biblia. Dinámica de juego: Se forman 2 equipos de al menos 2 integrantes. En cada una de las 7 partidas por turnos, un jugador toma una tarjeta del mazo con 3 historias bíblicas, elige una y la representa con mímica frente a su equipo para que la adivinen a tiempo. ¡Gana el equipo que más historias descubra!',
    price: 24900.00,
    image_url: '/images/products/luz-biblia-accion.jpg',
    video_url: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
    stock: 25,
    category: 'Juegos Familiares',
    age_range: '6 - 12',
  },
  {
    name: '¿Quién Soy? - Edición Personas de la Biblia',
    description: 'Un emocionante juego para reír y divertirse en familia o con amigos mientras aprenden más sobre las personas de la Biblia. Cada jugador se coloca una tarjeta en la frente sin verla y realiza preguntas que solo se puedan responder con "SÍ" o "NO" para deducir qué personaje bíblico le tocó antes de que termine su turno. ¡Risas y aprendizaje garantizados!',
    price: 21900.00,
    image_url: '/images/products/quien-soy.jpg',
    video_url: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
    stock: 30,
    category: 'Juegos Familiares',
    age_range: '6 - 12',
  },
  {
    name: '¿Recuerdas? - El Arca de Noé (2 a 4 años)',
    description: 'Un juego clásico de memoria y atención, presentado en un formato sencillo y colorido para los más pequeños (2 a 4 años). Basado en la historia bíblica de "El Arca de Noé". Incluye la historia bíblica parafraseada que los padres o educadores pueden leer a los pequeños antes de comenzar a jugar, estimulando la concentración, la retención visual y el aprendizaje de la fe desde temprana edad.',
    price: 18900.00,
    image_url: '/images/products/recuerdas-arca-de-noe.jpg',
    video_url: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
    stock: 20,
    category: 'Juegos Infantiles',
    age_range: '2 - 5',
  },
  {
    name: '¿Recuerdas? - La Reina Ester (2 a 4 años)',
    description: 'Juego de memoria y concentración para niños de 2 a 4 años inspirado en la historia bíblica de "La Reina Ester". Incluye la historia parafraseada para compartir antes de la partida, ayudando a los pequeños a ejercitar la memoria y atención mientras descubren elementos clave como el palacio, el cetro dorado, la corona y la valentía de Ester.',
    price: 18900.00,
    image_url: '/images/products/recuerdas-reina-ester.jpg',
    video_url: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
    stock: 20,
    category: 'Juegos Infantiles',
    age_range: '2 - 5',
  },
  {
    name: '¿Recuerdas? - El Rey David (2 a 4 años)',
    description: 'Juego de mesa educativo de atención y memoria para la primera infancia (2 a 4 años). Basado en la historia bíblica de "El Rey David". Viene con la historia adaptada para leer en familia antes de jugar, fortaleciendo el desarrollo cognitivo mientras los pequeños identifican al pastor y rey, la ovejita, el cuerno de unción, el arpa y la corona.',
    price: 18900.00,
    image_url: '/images/products/recuerdas-rey-david.jpg',
    video_url: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
    stock: 20,
    category: 'Juegos Infantiles',
    age_range: '2 - 5',
  },
  {
    name: '¿Recuerdas? Sílabas - El Arca de Noé (5 a 7 años)',
    description: 'Juego interactivo de memoria y lectoescritura para niños de 5 a 7 años. Cuenta con dos modalidades (básico y didáctico). Incluye la historia bíblica parafraseada con palabras clave resaltadas. Las cartas contienen imágenes y la división silábica de las palabras (2 sílabas por palabra) para que los niños ejerciten la memoria formando palabras de la historia del Arca de Noé.',
    price: 18900.00,
    image_url: '/images/products/recuerdas-silabas-arca-de-noe.jpg',
    video_url: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
    stock: 20,
    category: 'Juegos Infantiles',
    age_range: '6 - 12',
  },
  {
    name: '¿Recuerdas? Sílabas - La Reina Ester (5 a 7 años)',
    description: 'Juego de memoria y formación silábica para niños de 5 a 7 años con la temática de "La Reina Ester". Permite jugar en modo clásico o didáctico, reforzando la lectoescritura y el conocimiento bíblico al emparejar imágenes y sílabas de las palabras clave de la historia.',
    price: 18900.00,
    image_url: '/images/products/recuerdas-silabas-reina-ester.jpg',
    video_url: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
    stock: 20,
    category: 'Juegos Infantiles',
    age_range: '6 - 12',
  },
  {
    name: '¿Recuerdas? Sílabas - El Rey David (5 a 7 años)',
    description: 'Juego didáctico de memoria y lectoescritura para niños de 5 a 7 años inspirado en "El Rey David". Estimula la asociación de palabras, lectura temprana y memoria visual uniendo parejas de cartas que componen palabras de dos sílabas sobre la historia de David.',
    price: 18900.00,
    image_url: '/images/products/recuerdas-silabas-rey-david.jpg',
    video_url: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
    stock: 20,
    category: 'Juegos Infantiles',
    age_range: '6 - 12',
  },
  {
    name: '¿Recuerdas? Edición Clásica - El Rey David (5 a 7 años)',
    description: 'Juego clásico de memoria y concentración para niños de 5 a 7 años. Incluye la historia bíblica parafraseada de David para leer antes de jugar. Los jugadores colocan todas las cartas boca abajo y por turnos dan vuelta a dos cartas buscando hacer parejas; ¡quien consiga más parejas gana!',
    price: 18900.00,
    image_url: '/images/products/recuerdas-clasico-rey-david.jpg',
    video_url: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
    stock: 20,
    category: 'Juegos Infantiles',
    age_range: '6 - 12',
  },
  {
    name: '¿Recuerdas? Edición Clásica - El Arca de Noé (5 a 7 años)',
    description: 'Juego clásico de parejas y memoria para niños de 5 a 7 años ambientado en "El Arca de Noé". Desarrolla la atención y retención mientras los niños se divierten encontrando las cartas gemelas con las ilustraciones de Noé, los animales y el arca.',
    price: 18900.00,
    image_url: '/images/products/recuerdas-clasico-arca-de-noe.jpg',
    video_url: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
    stock: 20,
    category: 'Juegos Infantiles',
    age_range: '6 - 12',
  },
  {
    name: '¿Recuerdas? Edición Clásica - La Reina Ester (5 a 7 años)',
    description: 'Juego clásico de parejas y concentración para niños de 5 a 7 años inspirado en "La Reina Ester". Incluye la historia bíblica parafraseada para lectura grupal previa. Los jugadores se turnan volteando dos cartas en busca de parejas de imágenes sobre la reina Ester y el palacio.',
    price: 18900.00,
    image_url: '/images/products/recuerdas-clasico-reina-ester.jpg',
    video_url: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
    stock: 20,
    category: 'Juegos Infantiles',
    age_range: '6 - 12',
  },
]

async function seedDatabase() {
  console.log('🌱 Iniciando seed en Supabase...')

  const { data, error } = await supabase
    .from('products')
    .insert(products)
    .select()

  if (error) {
    console.error('\n❌ Error al insertar productos en Supabase:', error.message)
    if (error.message.includes('row-level security')) {
      console.log('\n💡 SOLUCIÓN:')
      console.log('El error se debe a las políticas de seguridad (RLS) de Supabase con la clave pública anónima.')
      console.log('Tienes 2 formas rápidas de solucionarlo:\n')
      console.log('👉 Opción A (Más rápida):')
      console.log('   1. Abre tu panel de Supabase: https://supabase.com/dashboard')
      console.log('   2. Entra en SQL Editor')
      console.log('   3. Copia y pega el contenido de "supabase/seed.sql" y haz clic en RUN.\n')
      console.log('👉 Opción B:')
      console.log('   Agrega tu clave secreta de administración a tu archivo .env.local:')
      console.log('   SUPABASE_SERVICE_ROLE_KEY=tu_service_role_secret_key')
      console.log('   (La encuentras en Supabase Dashboard > Project Settings > API > service_role key)\n')
    }
    process.exit(1)
  }

  console.log(`\n✅ ¡Éxito! Se han insertado ${data.length} productos en la tabla "products" de Supabase.`)
}

seedDatabase()

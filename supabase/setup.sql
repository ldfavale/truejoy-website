-- Crear la tabla de productos (juegos de mesa físicos)
create table if not exists public.products (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  description text,
  price numeric(10, 2) not null,
  image_url text,
  video_url text,
  stock integer not null default 0,
  category text,
  age_range text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Habilitar Row Level Security (RLS) en la tabla
alter table public.products enable row level security;

-- Crear una política que permita a cualquiera leer los productos
create policy "Cualquiera puede ver los productos" 
  on public.products 
  for select 
  using (true);

-- Insertar datos semilla (productos oficiales Truejoy basados en el catálogo físico)
insert into public.products (name, description, price, image_url, video_url, stock, category, age_range)
values 
  (
    'Luz, Biblia, Acción',
    'Un juego para reír y divertirse en donde todos juegan, trabajando en equipo a la vez que aprenden más sobre las historias de la Biblia. Dinámica de juego: Se forman 2 equipos de al menos 2 integrantes. En cada una de las 7 partidas por turnos, un jugador toma una tarjeta del mazo con 3 historias bíblicas, elige una y la representa con mímica frente a su equipo para que la adivinen a tiempo. ¡Gana el equipo que más historias descubra!',
    24900.00,
    '/images/products/luz-biblia-accion.jpg',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    25,
    'Juegos Familiares',
    '6 - 12'
  ),
  (
    '¿Quién Soy? - Edición Personas de la Biblia',
    'Un emocionante juego para reír y divertirse en familia o con amigos mientras aprenden más sobre las personas de la Biblia. Cada jugador se coloca una tarjeta en la frente sin verla y realiza preguntas que solo se puedan responder con "SÍ" o "NO" para deducir qué personaje bíblico le tocó antes de que termine su turno. ¡Risas y aprendizaje garantizados!',
    21900.00,
    '/images/products/quien-soy.jpg',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    30,
    'Juegos Familiares',
    '6 - 12'
  ),
  (
    '¿Recuerdas? - El Arca de Noé (2 a 4 años)',
    'Un juego clásico de memoria y atención, presentado en un formato sencillo y colorido para los más pequeños (2 a 4 años). Basado en la historia bíblica de "El Arca de Noé". Incluye la historia bíblica parafraseada que los padres o educadores pueden leer a los pequeños antes de comenzar a jugar, estimulando la concentración, la retención visual y el aprendizaje de la fe desde temprana edad.',
    18900.00,
    '/images/products/recuerdas-arca-de-noe.jpg',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    20,
    'Juegos Infantiles',
    '2 - 5'
  ),
  (
    '¿Recuerdas? - La Reina Ester (2 a 4 años)',
    'Juego de memoria y concentración para niños de 2 a 4 años inspirado en la historia bíblica de "La Reina Ester". Incluye la historia parafraseada para compartir antes de la partida, ayudando a los pequeños a ejercitar la memoria y atención mientras descubren elementos clave como el palacio, el cetro dorado, la corona y la valentía de Ester.',
    18900.00,
    '/images/products/recuerdas-reina-ester.jpg',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    20,
    'Juegos Infantiles',
    '2 - 5'
  ),
  (
    '¿Recuerdas? - El Rey David (2 a 4 años)',
    'Juego de mesa educativo de atención y memoria para la primera infancia (2 a 4 años). Basado en la historia bíblica de "El Rey David". Viene con la historia adaptada para leer en familia antes de jugar, fortaleciendo el desarrollo cognitivo mientras los pequeños identifican al pastor y rey, la ovejita, el cuerno de unción, el arpa y la corona.',
    18900.00,
    '/images/products/recuerdas-rey-david.jpg',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    20,
    'Juegos Infantiles',
    '2 - 5'
  ),
  (
    '¿Recuerdas? Sílabas - El Arca de Noé (5 a 7 años)',
    'Juego interactivo de memoria y lectoescritura para niños de 5 a 7 años. Cuenta con dos modalidades (básico y didáctico). Incluye la historia bíblica parafraseada con palabras clave resaltadas. Las cartas contienen imágenes y la división silábica de las palabras (2 sílabas por palabra) para que los niños ejerciten la memoria formando palabras de la historia del Arca de Noé.',
    18900.00,
    '/images/products/recuerdas-silabas-arca-de-noe.jpg',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    20,
    'Juegos Infantiles',
    '6 - 12'
  ),
  (
    '¿Recuerdas? Sílabas - La Reina Ester (5 a 7 años)',
    'Juego de memoria y formación silábica para niños de 5 a 7 años con la temática de "La Reina Ester". Permite jugar en modo clásico o didáctico, reforzando la lectoescritura y el conocimiento bíblico al emparejar imágenes y sílabas de las palabras clave de la historia.',
    18900.00,
    '/images/products/recuerdas-silabas-reina-ester.jpg',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    20,
    'Juegos Infantiles',
    '6 - 12'
  ),
  (
    '¿Recuerdas? Sílabas - El Rey David (5 a 7 años)',
    'Juego didáctico de memoria y lectoescritura para niños de 5 a 7 años inspirado en "El Rey David". Estimula la asociación de palabras, lectura temprana y memoria visual uniendo parejas de cartas que componen palabras de dos sílabas sobre la historia de David.',
    18900.00,
    '/images/products/recuerdas-silabas-rey-david.jpg',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    20,
    'Juegos Infantiles',
    '6 - 12'
  ),
  (
    '¿Recuerdas? Edición Clásica - El Rey David (5 a 7 años)',
    'Juego clásico de memoria y concentración para niños de 5 a 7 años. Incluye la historia bíblica parafraseada de David para leer antes de jugar. Los jugadores colocan todas las cartas boca abajo y por turnos dan vuelta a dos cartas buscando hacer parejas; ¡quien consiga más parejas gana!',
    18900.00,
    '/images/products/recuerdas-clasico-rey-david.jpg',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    20,
    'Juegos Infantiles',
    '6 - 12'
  ),
  (
    '¿Recuerdas? Edición Clásica - El Arca de Noé (5 a 7 años)',
    'Juego clásico de parejas y memoria para niños de 5 a 7 años ambientado en "El Arca de Noé". Desarrolla la atención y retención mientras los niños se divierten encontrando las cartas gemelas con las ilustraciones de Noé, los animales y el arca.',
    18900.00,
    '/images/products/recuerdas-clasico-arca-de-noe.jpg',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    20,
    'Juegos Infantiles',
    '6 - 12'
  ),
  (
    '¿Recuerdas? Edición Clásica - La Reina Ester (5 a 7 años)',
    'Juego clásico de parejas y concentración para niños de 5 a 7 años inspirado en "La Reina Ester". Incluye la historia bíblica parafraseada para lectura grupal previa. Los jugadores se turnan volteando dos cartas en busca de parejas de imágenes sobre la reina Ester y el palacio.',
    18900.00,
    '/images/products/recuerdas-clasico-reina-ester.jpg',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    20,
    'Juegos Infantiles',
    '6 - 12'
  );

-- Productos adicionales para probar paginación (25 productos en total)
insert into public.products (name, description, price, image_url, video_url, stock, category, age_range, created_at)
values
  (
    'David y Goliat',
    'Un juego de destreza y fe inspirado en el valiente David. Lanza, apunta y aprende sobre el coraje que viene de confiar en Dios frente a los gigantes de la vida.',
    21900.00,
    '/images/game-1.jpg',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    18,
    'Juegos Infantiles',
    '2 - 5',
    now() - interval '95 days'
  ),
  (
    'Parábolas de Jesús',
    'Descubre las enseñanzas de Jesús a través de parábolas ilustradas. Une personajes, resuelve acertijos y reflexiona sobre valores como el perdón, la generosidad y el amor al prójimo.',
    26900.00,
    '/images/game-2.jpg',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    22,
    'Juegos Familiares',
    '6 - 12',
    now() - interval '90 days'
  ),
  (
    'Reyes y Profetas',
    'Recorre la historia de Israel con reyes, profetas y momentos decisivos. Un juego de estrategia ligera ideal para profundizar en el Antiguo Testamento en familia.',
    32900.00,
    '/images/game-3.jpg',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    12,
    'Estrategia',
    '12 - 120',
    now() - interval '85 days'
  ),
  (
    'Creación del Mundo',
    'Arma el universo día a día en este juego educativo para los más pequeños. Colores, animales y elementos de la creación en un formato simple y lleno de ternura.',
    18900.00,
    '/images/game-4.jpg',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    35,
    'Juegos Infantiles',
    '2 - 5',
    now() - interval '80 days'
  ),
  (
    'Frutos del Espíritu',
    'Cartas y retos que invitan a practicar amor, paz, paciencia y bondad. Perfecto para grupos de jóvenes, células y reuniones familiares con dinámicas participativas.',
    15900.00,
    '/images/game-5.jpg',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    45,
    'Juegos de Cartas',
    '6 - 12',
    now() - interval '75 days'
  ),
  (
    'Proverbios Sabios',
    'Pon a prueba tu sabiduría con citas y situaciones basadas en el libro de Proverbios. Ideal para adolescentes y adultos que disfrutan de debates y aprendizaje profundo.',
    23900.00,
    '/images/game-1.jpg',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    20,
    'Juegos de Bolsillo',
    '12 - 120',
    now() - interval '70 days'
  ),
  (
    'Salmos de Alabanza',
    'Un juego musical y cooperativo que celebra la adoración. Combina retos creativos, reflexión y momentos de alabanza para toda la familia.',
    27900.00,
    '/images/game-2.jpg',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    16,
    'Juegos Familiares',
    '6 - 12',
    now() - interval '65 days'
  ),
  (
    'Viaje por Israel',
    'Recorre ciudades bíblicas, completa misiones y descubre lugares sagrados en un tablero ilustrado. Estrategia moderada con partidas de 45 a 60 minutos.',
    38900.00,
    '/images/game-3.jpg',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    8,
    'Estrategia',
    '12 - 120',
    now() - interval '60 days'
  ),
  (
    'Apóstoles en Acción',
    'Sigue los pasos de los discípulos después de Pentecostés. Misiones, cooperación y decisiones morales en un juego dinámico para jóvenes y adultos.',
    31900.00,
    '/images/game-4.jpg',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    14,
    'Estrategia',
    '12 - 120',
    now() - interval '55 days'
  ),
  (
    'Jonás y la Ballena',
    'Aventura marina para niños con mecánicas de memoria y cooperación. Una forma tierna de contar la historia de Jonás y la importancia de obedecer a Dios.',
    20900.00,
    '/images/game-5.jpg',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    28,
    'Juegos Infantiles',
    '2 - 5',
    now() - interval '50 days'
  ),
  (
    'Moisés y las Plagas',
    'Juego de cartas rápido sobre el Éxodo de Egipto. Aprende los eventos clave mientras compites por completar secuencias históricas.',
    16900.00,
    '/images/game-1.jpg',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    32,
    'Juegos de Cartas',
    '6 - 12',
    now() - interval '45 days'
  ),
  (
    'Daniel en el Foso',
    'Cooperativo para niños: trabajen juntos para ayudar a Daniel y aprender sobre oración y valentía. Partidas cortas ideales para la hora del cuento.',
    22900.00,
    '/images/game-2.jpg',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    19,
    'Juegos Infantiles',
    '2 - 5',
    now() - interval '40 days'
  ),
  (
    'Rut y Noemí',
    'Un juego de cartas sobre lealtad, amor familiar y provisión divina. Historia conmovedora adaptada para partidas ágiles de 20 minutos.',
    18900.00,
    '/images/game-3.jpg',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    24,
    'Juegos de Cartas',
    '6 - 12',
    now() - interval '35 days'
  ),
  (
    'Estér y el Rey',
    'Intriga, valentía y fe en la corte persa. Un juego de deducción ligero para adolescentes y adultos basado en el libro de Ester.',
    29900.00,
    '/images/game-4.jpg',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    11,
    'Estrategia',
    '12 - 120',
    now() - interval '30 days'
  ),
  (
    'Torre de Babel',
    'Construye, comunica y ríe con retos de cooperación y caos controlado. Perfecto para grupos grandes en retiros y eventos de iglesia.',
    25900.00,
    '/images/game-5.jpg',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    17,
    'Juegos Familiares',
    '6 - 12',
    now() - interval '25 days'
  ),
  (
    'Jerusalén Antigua',
    'Explora el templo, los muros y la vida cotidiana en la ciudad santa. Tablero detallado con mecánicas de exploración para toda la familia.',
    36900.00,
    '/images/game-1.jpg',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    9,
    'Estrategia',
    '12 - 120',
    now() - interval '20 days'
  ),
  (
    'Noé Construye',
    'Piezas grandes y reglas simples para armar el arca antes de la lluvia. Desarrolla motricidad fina y trabajo en equipo en los más pequeños.',
    19900.00,
    '/images/game-2.jpg',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    26,
    'Juegos Infantiles',
    '2 - 5',
    now() - interval '15 days'
  ),
  (
    'Misioneros del Mundo',
    'Viaja por continentes llevando el evangelio en un juego educativo de geografía y misión. Ideal para escuelas dominicales y familias misioneras.',
    28900.00,
    '/images/game-3.jpg',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    13,
    'Juegos Familiares',
    '6 - 12',
    now() - interval '10 days'
  ),
  (
    'Tabernáculo Sagrado',
    'Monta y aprende sobre el tabernáculo con piezas detalladas y tarjetas explicativas. Experiencia educativa profunda para jóvenes y adultos.',
    41900.00,
    '/images/game-4.jpg',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    6,
    'Estrategia',
    '12 - 120',
    now() - interval '5 days'
  ),
  (
    'Fe y Obra',
    'Mini juego de bolsillo con retos prácticos de servicio y reflexión. Llévalo a cualquier reunión y activa conversaciones significativas en minutos.',
    14900.00,
    '/images/game-5.jpg',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    50,
    'Juegos de Bolsillo',
    '12 - 120',
    now() - interval '1 day'
  );

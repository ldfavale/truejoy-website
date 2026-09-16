-- Seed de productos oficiales Truejoy basado en el catálogo físico
-- Ejecutar en Supabase SQL Editor o como script de migración inicial

-- Limpieza opcional previa si se desea reiniciar la tabla de productos
-- delete from public.products;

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

export interface StaticProfile {
  family: string;
  accords: string[];
  topNotes: string[];
  heartNotes: string[];
  baseNotes: string[];
  season: string;
  occasion: string;
  intensity: 'Sutil' | 'Moderada' | 'Intensa';
}

export const CATALOG_PROFILES_48: Record<string, StaticProfile> = {
  '1': {
    family: 'Aromática Fougère',
    accords: ['fresco especiado', 'ámbar', 'cítrico', 'aromático', 'almizclado'],
    topNotes: ['Bergamota de Calabria', 'Pimienta'],
    heartNotes: ['Pimienta de Sichuan', 'Lavanda', 'Pimienta rosa', 'Vetiver', 'Pachulí', 'Geranio'],
    baseNotes: ['Ambroxan', 'Cedro', 'Ládano'],
    season: 'Todo el año / Versátil',
    occasion: 'Uso diario, oficina y eventos especiales',
    intensity: 'Intensa'
  },
  '2': {
    family: 'Amaderada Aromática',
    accords: ['cítrico', 'amaderado', 'cálido especiado', 'aromático', 'ámbar'],
    topNotes: ['Pomelo', 'Limón', 'Menta', 'Pimienta rosa'],
    heartNotes: ['Jengibre', 'Nuez moscada', 'Jazmín', 'Iso E Super'],
    baseNotes: ['Incienso', 'Vetiver', 'Cedro', 'Sándalo', 'Pachulí'],
    season: 'Todo el año / Firma personal',
    occasion: 'Negocios, citas elegantes y noche',
    intensity: 'Moderada'
  },
  '3': {
    family: 'Aromática Acuática',
    accords: ['marino', 'cítrico', 'aromático', 'fresco'],
    topNotes: ['Lima', 'Limón', 'Bergamota', 'Jazmín', 'Naranja', 'Mandarina'],
    heartNotes: ['Notas marinas', 'Durazno', 'Fresia', 'Romero', 'Ciclamen'],
    baseNotes: ['Almizcle blanco', 'Cedro', 'Musgo de roble', 'Pachulí', 'Ámbar'],
    season: 'Primavera / Verano / Días soleados',
    occasion: 'Uso diario, paseos, oficina y aire libre',
    intensity: 'Moderada'
  },
  '4': {
    family: 'Amaderada Especiada',
    accords: ['cítrico', 'afrutado', 'amaderado', 'ahumado', 'cuero'],
    topNotes: ['Limón', 'Piña', 'Bergamota', 'Grosellas negras', 'Manzana'],
    heartNotes: ['Abedul', 'Jazmín', 'Rosa'],
    baseNotes: ['Almizcle', 'Ámbar gris', 'Pachulí', 'Vainilla'],
    season: 'Todo el año',
    occasion: 'Salidas, impacto nocturno y ocasiones especiales',
    intensity: 'Intensa'
  },
  '5': {
    family: 'Chipre Frutal',
    accords: ['afrutado', 'ahumado', 'amaderado', 'dulce', 'cuero'],
    topNotes: ['Piña', 'Bergamota', 'Grosellas negras', 'Manzana'],
    heartNotes: ['Abedul', 'Pachulí', 'Jazmín de Marruecos', 'Rosa'],
    baseNotes: ['Almizcle', 'Musgo de roble', 'Ámbar gris', 'Vainilla'],
    season: 'Todo el año / Alta presencia',
    occasion: 'Reuniones ejecutivas, eventos de gala y distinción',
    intensity: 'Intensa'
  },
  '6': {
    family: 'Floral Frutal Gourmand',
    accords: ['dulce', 'avainillado', 'afrutado', 'floral', 'atalcado'],
    topNotes: ['Grosellas negras', 'Pera'],
    heartNotes: ['Iris', 'Jazmín', 'Flor de azahar del naranjo'],
    baseNotes: ['Praliné', 'Vainilla', 'Pachulí', 'Haba tonka'],
    season: 'Otoño / Invierno / Clima fresco',
    occasion: 'Citas románticas, fiestas y celebraciones',
    intensity: 'Intensa'
  },
  '7': {
    family: 'Cítrica Ambarada',
    accords: ['cítrico', 'dulce', 'caramelo', 'ámbar', 'amaderado'],
    topNotes: ['Mandarina', 'Naranja', 'Azafrán'],
    heartNotes: ['Caramelo', 'Haba tonka', 'Tagetes'],
    baseNotes: ['Ambroxan', 'Cedro', 'Vetiver'],
    season: 'Todo el año',
    occasion: 'Salidas casuales, tarde y noche',
    intensity: 'Intensa'
  },
  '8': {
    family: 'Aromática Fougère',
    accords: ['avainillado', 'aromático', 'verde', 'fresco especiado', 'ámbar'],
    topNotes: ['Menta', 'Manzana verde', 'Limón'],
    heartNotes: ['Haba tonka', 'Ambroxan', 'Geranio'],
    baseNotes: ['Vainilla de Madagascar', 'Cedro de Virginia', 'Vetiver', 'Musgo de roble'],
    season: 'Noche / Fiestas / Clima templado',
    occasion: 'Fiestas, eventos sociales y conquista',
    intensity: 'Intensa'
  },
  '9': {
    family: 'Amaderada Acuática',
    accords: ['cítrico', 'aromático', 'fresco especiado', 'acuático', 'floral'],
    topNotes: ['Yuzu', 'Limón', 'Bergamota', 'Mandarina', 'Ciprés'],
    heartNotes: ['Lirio de los valles', 'Nuez moscada', 'Loto azul', 'Canela'],
    baseNotes: ['Vetiver de Tahití', 'Almizcle', 'Cedro', 'Sándalo', 'Ámbar'],
    season: 'Primavera / Verano / Calor',
    occasion: 'Uso diario refrescante y oficina',
    intensity: 'Moderada'
  },
  '10': {
    family: 'Amaderada Aromática',
    accords: ['amaderado', 'atalcado', 'cuero', 'cálido especiado', 'violeta'],
    topNotes: ['Cardamomo', 'Violeta', 'Papiro de Egipto'],
    heartNotes: ['Iris', 'Ámbar', 'Cedro'],
    baseNotes: ['Sándalo', 'Cuero', 'Almizcle'],
    season: 'Todo el año / Firma vanguardista',
    occasion: 'Galerías, reuniones creativas y estilo urbano',
    intensity: 'Intensa'
  },
  '11': {
    family: 'Ámbar Fougère',
    accords: ['avainillado', 'ámbar', 'aromático', 'cálido especiado'],
    topNotes: ['Vainilla de Bourbon', 'Ámbar'],
    heartNotes: ['Lavanda'],
    baseNotes: ['Vetiver ahumado'],
    season: 'Otoño / Invierno / Noche',
    occasion: 'Salidas nocturnas y citas',
    intensity: 'Intensa'
  },
  '12': {
    family: 'Ámbar Frutal',
    accords: ['afrutado', 'cítrico', 'dulce', 'almizclado', 'atalcado'],
    topNotes: ['Naranja de Sicilia', 'Bergamota de Calabria', 'Limón de Sicilia'],
    heartNotes: ['Frutas mediterráneas'],
    baseNotes: ['Almizcle blanco', 'Vainilla de Madagascar', 'Ámbar'],
    season: 'Todo el año',
    occasion: 'Eventos de lujo, viajes y salidas exclusivas',
    intensity: 'Intensa'
  },
  '13': {
    family: 'Ámbar Floral',
    accords: ['cítrico', 'pachulí', 'floral blanco', 'dulce', 'rosas'],
    topNotes: ['Naranja', 'Mandarina', 'Bergamota', 'Flor de azahar'],
    heartNotes: ['Rosa turca', 'Jazmín', 'Mimosa', 'Ylang-ylang'],
    baseNotes: ['Pachulí', 'Almizcle blanco', 'Vainilla', 'Vetiver', 'Haba tonka'],
    season: 'Todo el año / Versátil elegante',
    occasion: 'Oficina ejecutiva, citas y eventos formales',
    intensity: 'Intensa'
  },
  '14': {
    family: 'Floral Frutal',
    accords: ['cítrico', 'amaderado', 'fresco', 'afrutado', 'aromático'],
    topNotes: ['Limón siciliano', 'Manzana', 'Cedro', 'Campanilla'],
    heartNotes: ['Bambú', 'Jazmín', 'Rosa blanca'],
    baseNotes: ['Cedro', 'Almizcle', 'Ámbar'],
    season: 'Primavera / Verano / Calor',
    occasion: 'Día a día, fines de semana y vacaciones',
    intensity: 'Moderada'
  },
  '15': {
    family: 'Amaderada Especiada',
    accords: ['amaderado', 'afrutado', 'cálido especiado', 'avainillado', 'canela'],
    topNotes: ['Manzana', 'Ciruela', 'Bergamota', 'Limón', 'Musgo de roble'],
    heartNotes: ['Canela', 'Caoba', 'Clavel'],
    baseNotes: ['Vainilla', 'Sándalo', 'Cedro', 'Vetiver', 'Olivo'],
    season: 'Todo el año',
    occasion: 'Trabajo diario, negocios y reuniones formales',
    intensity: 'Moderada'
  },
  '16': {
    family: 'Amaderada Acuática',
    accords: ['marino', 'cítrico', 'aromático', 'ámbar', 'amaderado'],
    topNotes: ['Notas marinas', 'Pomelo', 'Mandarina'],
    heartNotes: ['Hoja de laurel', 'Jazmín'],
    baseNotes: ['Ámbar gris', 'Madera de gaiac', 'Musgo de roble', 'Pachulí'],
    season: 'Primavera / Verano / Todo el año',
    occasion: 'Gimnasio, salidas con amigos y citas casuales',
    intensity: 'Intensa'
  },
  '17': {
    family: 'Floral Frutal Gourmand',
    accords: ['afrutado', 'dulce', 'amaderado', 'atalcado', 'almizclado'],
    topNotes: ['Fresa', 'Frambuesa', 'Mora', 'Grosellas negras', 'Cereza'],
    heartNotes: ['Violeta', 'Jazmín'],
    baseNotes: ['Almizcle', 'Vainilla', 'Ámbar', 'Pachulí', 'Musgo de roble'],
    season: 'Primavera / Otoño / Todo el año',
    occasion: 'Uso diario moderno y salidas casuales',
    intensity: 'Moderada'
  },
  '18': {
    family: 'Floral Frutal',
    accords: ['champán', 'afrutado', 'floral', 'amaderado', 'dulce'],
    topNotes: ['Champán rosado', 'Notas afrutadas'],
    heartNotes: ['Flor del duraznero'],
    baseNotes: ['Notas amaderadas', 'Almizcle blanco', 'Ámbar'],
    season: 'Todo el año / Noches festivas',
    occasion: 'Fiestas, cócteles y salidas nocturnas',
    intensity: 'Moderada'
  },
  '19': {
    family: 'Aromática Fougère',
    accords: ['aromático', 'marino', 'ozónico', 'fresco especiado', 'verde'],
    topNotes: ['Pepino', 'Melón', 'Mandarina'],
    heartNotes: ['Albahaca', 'Salvia', 'Geranio'],
    baseNotes: ['Gamuza', 'Notas amaderadas', 'Almizcle'],
    season: 'Primavera / Verano',
    occasion: 'Uso diario impecable y reuniones al aire libre',
    intensity: 'Moderada'
  },
  '20': {
    family: 'Amaderada Especiada',
    accords: ['cálido especiado', 'canela', 'cuero', 'ámbar', 'cítrico'],
    topNotes: ['Mandarina roja', 'Pomelo', 'Menta'],
    heartNotes: ['Canela', 'Notas especiadas', 'Rosa'],
    baseNotes: ['Ámbar', 'Cuero', 'Notas amaderadas', 'Pachulí hindú'],
    season: 'Otoño / Invierno / Noche',
    occasion: 'Eventos nocturnos, fiestas y vida social activa',
    intensity: 'Intensa'
  },
  '21': {
    family: 'Ámbar Especiada',
    accords: ['cálido especiado', 'ámbar', 'dulce', 'atalcado', 'amaderado'],
    topNotes: ['Coriandro', 'Mandarina', 'Durazno', 'Jazmín', 'Rosa de Bulgaria'],
    heartNotes: ['Mimosa', 'Clavo de olor', 'Flor de azahar', 'Trébol blanco', 'Rosa'],
    baseNotes: ['Ládano', 'Ámbar', 'Sándalo', 'Haba tonka', 'Opopónaco', 'Vainilla'],
    season: 'Otoño / Invierno / Noche',
    occasion: 'Cenas de gala y ocasiones de máxima etiqueta',
    intensity: 'Intensa'
  },
  '22': {
    family: 'Chipre Floral',
    accords: ['pachulí', 'cítrico', 'floral blanco', 'dulce', 'especiado suave'],
    topNotes: ['Pachulí', 'Pimienta rosa', 'Piña', 'Jacinto', 'Iris'],
    heartNotes: ['Limón', 'Jazmín', 'Rosa'],
    baseNotes: ['Pachulí', 'Almizcle', 'Vetiver', 'Vainilla'],
    season: 'Todo el año',
    occasion: 'Trabajo, paseos y ocasiones especiales',
    intensity: 'Moderada'
  },
  '23': {
    family: 'Ámbar Vainilla',
    accords: ['avainillado', 'dulce', 'afrutado', 'cálido especiado', 'ámbar'],
    topNotes: ['Manzana', 'Canela', 'Lavanda silvestre', 'Bergamota'],
    heartNotes: ['Flor de azahar del naranjo', 'Lirio de los valles'],
    baseNotes: ['Vainilla', 'Haba tonka', 'Ámbar', 'Pachulí'],
    season: 'Noche / Clima templado y frío',
    occasion: 'Fiestas nocturnas y citas',
    intensity: 'Intensa'
  },
  '24': {
    family: 'Ámbar Fougère',
    accords: ['avainillado', 'aromático', 'fresco especiado', 'lavanda', 'cálido especiado'],
    topNotes: ['Lavanda', 'Menta', 'Cardamomo', 'Bergamota', 'Artemisia'],
    heartNotes: ['Canela', 'Flor de azahar del naranjo', 'Alcaravea'],
    baseNotes: ['Vainilla', 'Haba tonka', 'Ámbar', 'Sándalo', 'Cedro'],
    season: 'Todo el año / Noche y clima fresco',
    occasion: 'Eventos nocturnos, citas y salidas',
    intensity: 'Intensa'
  },
  '25': {
    family: 'Floral Frutal',
    accords: ['floral blanco', 'floral', 'afrutado', 'dulce', 'fresco'],
    topNotes: ['Pera', 'Melón', 'Magnolia', 'Durazno', 'Mandarina', 'Bergamota'],
    heartNotes: ['Jazmín', 'Lirio de los valles', 'Tuberosa', 'Fresia', 'Rosa', 'Orquídea', 'Ciruela', 'Violeta'],
    baseNotes: ['Almizcle', 'Vainilla', 'Cedro', 'Zarzamora'],
    season: 'Primavera / Verano / Todo el año',
    occasion: 'Bodas, eventos elegantes y momentos especiales',
    intensity: 'Moderada'
  },
  '26': {
    family: 'Cítrica Aromática',
    accords: ['cítrico', 'aromático', 'verde', 'fresco especiado', 'afrutado'],
    topNotes: ['Menta', 'Bergamota', 'Pomelo', 'Lavanda'],
    heartNotes: ['Manzana verde', 'Arándano rojo', 'Rosa amarilla'],
    baseNotes: ['Flor del algodonero', 'Cactus', 'Ámbar'],
    season: 'Primavera / Verano',
    occasion: 'Uso diario relajado, deportes y paseos',
    intensity: 'Moderada'
  },
  '27': {
    family: 'Floral Aldehídica',
    accords: ['aldehídico', 'atalcado', 'floral blanco', 'amaderado', 'amarillo floral'],
    topNotes: ['Aldehídos', 'Ylang-ylang', 'Neroli', 'Bergamota', 'Limón'],
    heartNotes: ['Iris', 'Jazmín', 'Rosa', 'Raíz de lirio', 'Lirio de los valles'],
    baseNotes: ['Algalia', 'Almizcle', 'Sándalo', 'Ámbar', 'Musgo de roble', 'Vainilla', 'Pachulí'],
    season: 'Otoño / Invierno / Noche',
    occasion: 'Gala, eventos formales y ocasiones cumbre',
    intensity: 'Intensa'
  },
  '28': {
    family: 'Ámbar Especiada',
    accords: ['cálido especiado', 'aromático', 'cacao', 'amaderado', 'ámbar'],
    topNotes: ['Pimienta blanca', 'Pimienta negra', 'Bergamota'],
    heartNotes: ['Salvia', 'Cedro'],
    baseNotes: ['Haba tonka', 'Cacao', 'Amberwood'],
    season: 'Otoño / Invierno / Noche',
    occasion: 'Salidas nocturnas y vida social',
    intensity: 'Intensa'
  },
  '29': {
    family: 'Floral Frutal',
    accords: ['afrutado', 'verde', 'acuático', 'fresco', 'ozónico'],
    topNotes: ['Pepino', 'Pomelo', 'Magnolia'],
    heartNotes: ['Manzana verde', 'Lirio de los valles', 'Tuberosa', 'Violeta', 'Rosa'],
    baseNotes: ['Notas amaderadas', 'Sándalo', 'Ámbar'],
    season: 'Primavera / Verano',
    occasion: 'Día a día en la ciudad y paseos casuales',
    intensity: 'Moderada'
  },
  '30': {
    family: 'Ámbar Floral',
    accords: ['cereza', 'dulce', 'almendrado', 'avainillado', 'licor'],
    topNotes: ['Cereza ácida', 'Almendra amarga', 'Licor'],
    heartNotes: ['Cereza ácida', 'Ciruela', 'Rosa turca', 'Jazmín Sambac'],
    baseNotes: ['Haba tonka', 'Vainilla', 'Bálsamo del Perú', 'Canela', 'Sándalo', 'Cedro', 'Clavo'],
    season: 'Otoño / Invierno / Noche',
    occasion: 'Citas íntimas, noche exclusiva y eventos gourmand',
    intensity: 'Intensa'
  },
  '31': {
    family: 'Chipre Floral',
    accords: ['miel', 'dulce', 'floral blanco', 'cítrico', 'caramelo'],
    topNotes: ['Naranja sanguina', 'Mandarina'],
    heartNotes: ['Miel', 'Gardenia', 'Flor de azahar', 'Jazmín', 'Melocotón'],
    baseNotes: ['Cera de abeja', 'Pachulí', 'Caramelo', 'Regaliz'],
    season: 'Otoño / Invierno / Noche',
    occasion: 'Fiestas, diversión nocturna y salidas con amigas',
    intensity: 'Intensa'
  },
  '32': {
    family: 'Ámbar Floral',
    accords: ['atalcado', 'avainillado', 'iris', 'dulce', 'cuero'],
    topNotes: ['Pomelo', 'Bergamota'],
    heartNotes: ['Iris', 'Rosa de Bulgaria', 'Praliné'],
    baseNotes: ['Vainilla', 'Cuero', 'Pachulí'],
    season: 'Todo el año / Elegancia italiana',
    occasion: 'Citas, cenas finas y uso diario refinado',
    intensity: 'Moderada'
  },
  '33': {
    family: 'Ámbar Especiada',
    accords: ['cítrico', 'aromático', 'fresco especiado', 'ambarado', 'marino'],
    topNotes: ['Pomelo', 'Jengibre', 'Bergamota'],
    heartNotes: ['Romero', 'Notas acuáticas', 'Salvia', 'Geranio'],
    baseNotes: ['Ambroxan', 'Ámbar', 'Ládano'],
    season: 'Todo el año / Exclusividad',
    occasion: 'Viajes de negocios, reuniones de alto nivel y diario premium',
    intensity: 'Intensa'
  },
  '34': {
    family: 'Ámbar Vainilla',
    accords: ['avainillado', 'ron', 'maracuyá', 'dulce', 'tropical'],
    topNotes: ['Ron', 'Maracuyá'],
    heartNotes: ['Gardenia', 'Almizcle'],
    baseNotes: ['Vainilla', 'Haba tonka'],
    season: 'Todo el año / Noche',
    occasion: 'Fiestas, discoteca y eventos nocturnos',
    intensity: 'Intensa'
  },
  '35': {
    family: 'Amaderada Aromática',
    accords: ['aromático', 'fresco especiado', 'verde', 'amaderado', 'cítrico'],
    topNotes: ['Menta', 'Notas verdes', 'Bergamota', 'Yuzu'],
    heartNotes: ['Lavanda', 'Romero', 'Hojas de violeta', 'Flor de las nieves'],
    baseNotes: ['Ciprés', 'Cedro', 'Bálsamo de abeto', 'Almizcle'],
    season: 'Primavera / Verano / Todo el año',
    occasion: 'Oficina, actividades deportivas y aire libre',
    intensity: 'Moderada'
  },
  '36': {
    family: 'Amaderada Aromática',
    accords: ['amaderado', 'cítrico', 'floral blanco', 'aromático', 'cuero'],
    topNotes: ['Pomelo', 'Romero', 'Cardamomo'],
    heartNotes: ['Ylang-ylang', 'Tuberosa'],
    baseNotes: ['Gamuza', 'Cedro de Virginia', 'Cuero', 'Vetiver'],
    season: 'Primavera / Verano',
    occasion: 'Casual diario, tenis, paseos y días cálidos',
    intensity: 'Moderada'
  },
  '37': {
    family: 'Aromática Acuática',
    accords: ['marino', 'cítrico', 'aromático', 'fresco'],
    topNotes: ['Lima', 'Limón', 'Bergamota', 'Jazmín'],
    heartNotes: ['Notas marinas', 'Romero', 'Ciclamen'],
    baseNotes: ['Cedro', 'Almizcle blanco', 'Musgo de roble'],
    season: 'Primavera / Verano',
    occasion: 'Día a día, trabajo y paseos casuales',
    intensity: 'Moderada'
  },
  '38': {
    family: 'Amaderada Aromática',
    accords: ['afrutado', 'aromático', 'tropical', 'dulce', 'amaderado'],
    topNotes: ['Mango helado', 'Salvia', 'Notas verdes'],
    heartNotes: ['Artemisia', 'Hedeona'],
    baseNotes: ['Pachulí negro', 'Sándalo', 'Haba tonka'],
    season: 'Todo el año / Noche y tarde',
    occasion: 'Salidas nocturnas, citas y reuniones con amigos',
    intensity: 'Intensa'
  },
  '39': {
    family: 'Floral Frutal',
    accords: ['afrutado', 'floral', 'cítrico', 'verde', 'fresco'],
    topNotes: ['Manzana verde', 'Mandarina italiana', 'Osmanto japonés'],
    heartNotes: ['Fresia amarilla', 'Magnolia', 'Boronia'],
    baseNotes: ['Almizcle blanco', 'Iris'],
    season: 'Primavera / Verano',
    occasion: 'Universidad, paseos y días soleados',
    intensity: 'Moderada'
  },
  '40': {
    family: 'Ámbar Vainilla',
    accords: ['dulce', 'avainillado', 'afrutado', 'tropical', 'atalcado'],
    topNotes: ['Orquídea', 'Heliotropo', 'Mandarina'],
    heartNotes: ['Acorde goloso', 'Frutas tropicales'],
    baseNotes: ['Vainilla', 'Almizcle', 'Sándalo'],
    season: 'Todo el año / Dulzura cremosa',
    occasion: 'Día a día, salidas y momentos acogedores',
    intensity: 'Intensa'
  },
  '41': {
    family: 'Floral Frutal Gourmand',
    accords: ['tropical', 'mango', 'dulce', 'afrutado', 'avainillado', 'coco'],
    topNotes: ['Mango', 'Coco', 'Maracuyá'],
    heartNotes: ['Jazmín', 'Heliotropo', 'Flor de azahar'],
    baseNotes: ['Vainilla', 'Cachemira', 'Almizcle'],
    season: 'Primavera / Verano / Días cálidos',
    occasion: 'Playa, paseos veraniegos y ocasiones alegres',
    intensity: 'Intensa'
  },
  '42': {
    family: 'Ámbar Floral',
    accords: ['floral', 'pachulí', 'dulce', 'cálido especiado', 'atalcado'],
    topNotes: ['Té', 'Bergamota', 'Osmanto'],
    heartNotes: ['Orquídea', 'Jazmín Sambac', 'Rosa', 'Fresia', 'Flor de azahar'],
    baseNotes: ['Pachulí', 'Almizcle', 'Vainilla'],
    season: 'Otoño / Invierno / Primavera fresca',
    occasion: 'Citas románticas, fiestas y cenas formales',
    intensity: 'Intensa'
  },
  '43': {
    family: 'Ámbar Vainilla',
    accords: ['café', 'avainillado', 'dulce', 'cálido especiado', 'floral blanco'],
    topNotes: ['Pera', 'Pimienta rosa', 'Flor de azahar del naranjo'],
    heartNotes: ['Café', 'Jazmín', 'Almendra amarga', 'Regaliz'],
    baseNotes: ['Vainilla', 'Pachulí', 'Cedro', 'Madera de cachemira'],
    season: 'Otoño / Invierno / Noche',
    occasion: 'Salidas nocturnas, fiestas y citas seductoras',
    intensity: 'Intensa'
  },
  '44': {
    family: 'Amaderada Aromática',
    accords: ['cítrico', 'amaderado', 'fresco especiado', 'aromático'],
    topNotes: ['Limón de Amalfi', 'Pomelo', 'Bergamota', 'Resina de elemí'],
    heartNotes: ['Jengibre', 'Vetiver', 'Cedro de Virginia'],
    baseNotes: ['Lavanda', 'Sándalo', 'Romero'],
    season: 'Primavera / Verano',
    occasion: 'Deportes, trabajo diurno y climas cálidos',
    intensity: 'Moderada'
  },
  '45': {
    family: 'Cítrica Aromática',
    accords: ['cítrico', 'verde', 'aromático', 'fresco', 'amaderado'],
    topNotes: ['Limón', 'Notas verdes', 'Bergamota', 'Piña', 'Mandarina', 'Cardamomo', 'Papaya'],
    heartNotes: ['Lirio de los valles', 'Jazmín', 'Violeta', 'Nuez moscada', 'Rosa', 'Raíz de lirio'],
    baseNotes: ['Acorde verde', 'Almizcle', 'Cedro', 'Sándalo', 'Musgo de roble', 'Ámbar'],
    season: 'Primavera / Verano',
    occasion: 'Uso diario unisex, frescura después de la ducha',
    intensity: 'Moderada'
  },
  '46': {
    family: 'Amaderada Especiada',
    accords: ['cálido especiado', 'cítrico', 'aromático', 'fresco especiado', 'canela'],
    topNotes: ['Lima', 'Bergamota', 'Canela', 'Naranja', 'Mandarina', 'Clavo de olor', 'Nuez moscada'],
    heartNotes: ['Lavanda', 'Cilantro'],
    baseNotes: ['Almizcle', 'Pachulí', 'Sándalo', 'Cedro rojo', 'Vetiver', 'Musgo de roble'],
    season: 'Todo el año / Versátil',
    occasion: 'Oficina, salidas y uso diario con presencia',
    intensity: 'Intensa'
  },
  '47': {
    family: 'Cítrica Aromática',
    accords: ['verde', 'cítrico', 'aromático', 'fresco', 'especiado suave'],
    topNotes: ['Limón', 'Bergamota', 'Menta', 'Cáscara de naranja', 'Ruibarbo'],
    heartNotes: ['Jazmín', 'Musgo de roble', 'Hinojo', 'Almizcle', 'Clavel', 'Ámbar blanco'],
    baseNotes: ['Té verde', 'Jazmín', 'Musgo de roble', 'Almizcle', 'Semillas de apio', 'Alcaravea'],
    season: 'Primavera / Verano / Calor',
    occasion: 'Sensación de calma, trabajo en casa y días soleados',
    intensity: 'Sutil'
  },
  '48': {
    family: 'Ámbar Floral',
    accords: ['dulce', 'cacao', 'avainillado', 'afrutado', 'floral'],
    topNotes: ['Manzana', 'Nenúfar', 'Mandarina', 'Albaricoque'],
    heartNotes: ['Chocolate negro', 'Guayaba', 'Tiaré', 'Tuberosa'],
    baseNotes: ['Vainilla', 'Ámbar', 'Notas amaderadas'],
    season: 'Todo el año',
    occasion: 'Momentos románticos, juventud y diario alegre',
    intensity: 'Moderada'
  },
  '49': {
    family: 'Aromática Especiada',
    accords: ['cálido especiado', 'amaderado', 'fresco especiado', 'lavanda', 'aromático'],
    topNotes: ['Canela', 'Nuez moscada', 'Cardamomo', 'Pomelo'],
    heartNotes: ['Lavanda'],
    baseNotes: ['Regaliz', 'Sándalo', 'Ámbar', 'Pachulí', 'Vetiver'],
    season: 'Otoño / Invierno / Noche',
    occasion: 'Citas nocturnas, eventos formales y ocasiones especiales',
    intensity: 'Intensa'
  },
  '50': {
    family: 'Ámbar Amaderada',
    accords: ['amaderado', 'mineral', 'aromático', 'cálido especiado', 'salado'],
    topNotes: ['Notas minerales', 'Hojas de violeta', 'Sal'],
    heartNotes: ['Jengibre', 'Salvia'],
    baseNotes: ['Notas amaderadas', 'Vetiver'],
    season: 'Todo el año / Versátil',
    occasion: 'Uso diario, salidas con amigos, estilo urbano',
    intensity: 'Moderada'
  },
  '51': {
    family: 'Aromática Acuática',
    accords: ['marino', 'aromático', 'cítrico', 'mineral', 'fresco especiado'],
    topNotes: ['Notas marinas', 'Aquozone', 'Bergamota', 'Mandarina verde'],
    heartNotes: ['Romero', 'Lavanda', 'Ciprés', 'Lentisco'],
    baseNotes: ['Notas minerales', 'Almizcle', 'Pachulí', 'Ámbar'],
    season: 'Primavera / Verano / Calor',
    occasion: 'Días calurosos, playa, oficina, firma fresca',
    intensity: 'Moderada'
  },
  '52': {
    family: 'Ámbar Fougère',
    accords: ['avainillado', 'dulce', 'miel', 'ámbar', 'cálido especiado', 'lavanda'],
    topNotes: ['Lavanda', 'Menta'],
    heartNotes: ['Vainilla', 'Benjuí'],
    baseNotes: ['Miel', 'Haba tonka', 'Tabaco'],
    season: 'Otoño / Invierno / Noches frescas',
    occasion: 'Citas nocturnas, fiestas, seducción',
    intensity: 'Intensa'
  },
  '53': {
    family: 'Aromática Fougère',
    accords: ['avainillado', 'aromático', 'dulce', 'cálido especiado', 'afrutados'],
    topNotes: ['Cardamomo', 'Pimienta rosa', 'Hojas de violeta', 'Menta'],
    heartNotes: ['Piña', 'Canela', 'Melón', 'Salvia', 'Lavanda'],
    baseNotes: ['Vainilla', 'Castaña caramelizada', 'Cedro', 'Madera de gaiac', 'Amberwood'],
    season: 'Otoño / Invierno / Climas frescos',
    occasion: 'Citas románticas, salidas informales elegantes, noche',
    intensity: 'Intensa'
  },
  '54': {
    family: 'Almizcle Amaderado Floral',
    accords: ['cítrico', 'verde', 'amaderado', 'fresco especiado', 'aromático'],
    topNotes: ['Notas verdes', 'Pomelo', 'Especias', 'Bergamota', 'Lavanda', 'Petit grain'],
    heartNotes: ['Jengibre', 'Gardenia', 'Violeta', 'Salvia'],
    baseNotes: ['Almizcle', 'Sándalo', 'Incienso', 'Vetiver', 'Madera de gaiac'],
    season: 'Primavera / Verano / Todo el año',
    occasion: 'Oficina, uso diario urbano, salidas casuales',
    intensity: 'Moderada'
  },
  '55': {
    family: 'Ámbar Especiada',
    accords: ['cálido especiado', 'cuero', 'amaderado', 'ron', 'tabaco', 'avainillado'],
    topNotes: ['Especias', 'Ron', 'Tabaco'],
    heartNotes: ['Cuero', 'Iris', 'Tuberosa'],
    baseNotes: ['Haba tonka', 'Benjuí', 'Madera de gaiac'],
    season: 'Otoño / Invierno / Noche',
    occasion: 'Eventos de gala, citas formales, noche fría',
    intensity: 'Intensa'
  },
  '56': {
    family: 'Aromática Acuática',
    accords: ['marino', 'aromático', 'humo', 'balsámico', 'fresco especiado'],
    topNotes: ['Notas marinas', 'Bergamota'],
    heartNotes: ['Romero', 'Salvia', 'Geranio'],
    baseNotes: ['Incienso', 'Pachulí'],
    season: 'Primavera / Verano / Noches templadas',
    occasion: 'Eventos elegantes, cenas de noche, presencia magnética',
    intensity: 'Intensa'
  },
  '57': {
    family: 'Floral Frutal',
    accords: ['cereza', 'dulce', 'almendrado', 'avainillado', 'rosas'],
    topNotes: ['Cereza ácida', 'Almendra amarga'],
    heartNotes: ['Rosa', 'Azucena'],
    baseNotes: ['Vainilla Bourbon', 'Vetiver'],
    season: 'Todo el año / Noche / Fiestas',
    occasion: 'Fiestas, salidas nocturnas, eventos especiales',
    intensity: 'Intensa'
  },
  '58': {
    family: 'Ámbar Floral',
    accords: ['floral blanco', 'dulce', 'cálido especiado', 'avainillado', 'cacao'],
    topNotes: ['Almendra', 'Café', 'Bergamota', 'Limón'],
    heartNotes: ['Tuberosa', 'Jazmín Sambac', 'Flor de azahar', 'Rosa'],
    baseNotes: ['Haba tonka', 'Cacao', 'Vainilla', 'Sándalo', 'Ámbar'],
    season: 'Otoño / Invierno / Noche',
    occasion: 'Noches de fiesta, citas, empoderamiento',
    intensity: 'Intensa'
  },
  '59': {
    family: 'Amaderada Especiada',
    accords: ['rosas', 'cálido especiado', 'floral', 'amaderado', 'afrutado', 'aromático'],
    topNotes: ['Pimienta rosa', 'Pera', 'Nuez moscada', 'Elemí', 'Bergamota'],
    heartNotes: ['Rosa', 'Clavo de olor', 'Magnolia', 'Flor de lino'],
    baseNotes: ['Cashmeran', 'Vetiver de Haití', 'Sándalo', 'Ámbar'],
    season: 'Primavera / Otoño / Todo el año',
    occasion: 'Estilo vanguardista, citas originales, noche y día con personalidad',
    intensity: 'Intensa'
  },
  '60': {
    family: 'Ámbar Floral',
    accords: ['ámbar', 'amaderado', 'cálido especiado', 'fresco especiado', 'metálico'],
    topNotes: ['Azafrán', 'Jazmín'],
    heartNotes: ['Amberwood', 'Ámbar gris'],
    baseNotes: ['Resina de abeto', 'Cedro'],
    season: 'Todo el año / Firma de lujo',
    occasion: 'Eventos exclusivos, cenas de gala, distinción máxima',
    intensity: 'Intensa'
  },
  '61': {
    family: 'Cuero Aromático Amaderado',
    accords: ['cuero', 'aromático', 'amaderado', 'fresco especiado', 'ozónico', 'floral'],
    topNotes: ['Lavanda', 'Mandarina', 'Flor de espino', 'Nuez moscada', 'Cedro', 'Bergamota', 'Manzanilla', 'Limón'],
    heartNotes: ['Nuez moscada', 'Madreselva', 'Clavel', 'Sándalo', 'Hojas de violeta', 'Jazmín', 'Lirio de los valles', 'Cedro'],
    baseNotes: ['Cuero', 'Haba tonka', 'Ámbar', 'Pachulí', 'Almizcle', 'Vetiver'],
    season: 'Otoño / Invierno / Noche',
    occasion: 'Eventos nocturnos, carácter clásico e imponente, citas elegantes',
    intensity: 'Intensa'
  },
  '62': {
    family: 'Floral',
    accords: ['floral blanco', 'floral', 'dulce', 'afrutado', 'amaderado', 'atalcado', 'tuberosa'],
    topNotes: ['Flor de azahar', 'Durazno', 'Ciruela', 'Neroli', 'Palo de rosa', 'Mandarina', 'Violeta'],
    heartNotes: ['Tuberosa', 'Mimosa', 'Gardenia', 'Ylang-ylang', 'Jazmín', 'Acacia', 'Clavel', 'Grosellas negras', 'Rosa', 'Orquídea'],
    baseNotes: ['Sándalo', 'Vainilla', 'Ámbar', 'Haba tonka', 'Almizcle', 'Cedro'],
    season: 'Todo el año / Primavera y Otoño',
    occasion: 'Bodas, eventos románticos, cenas de gala y distinción femenina',
    intensity: 'Intensa'
  },
  '63': {
    family: 'Ámbar Vainilla',
    accords: ['dulce', 'pachulí', 'cálido especiado', 'afrutado', 'caramelo', 'cacao', 'avainillado', 'miel'],
    topNotes: ['Algodón de azúcar', 'Coco', 'Grosellas negras', 'Melón', 'Jazmín', 'Bergamota', 'Piña', 'Mandarina'],
    heartNotes: ['Miel', 'Frutos rojos', 'Zarzamora', 'Ciruela', 'Durazno', 'Jazmín', 'Orquídea', 'Rosa', 'Lirio de los valles', 'Nuez moscada'],
    baseNotes: ['Pachulí', 'Chocolate', 'Caramelo', 'Vainilla', 'Haba tonka', 'Ámbar', 'Almizcle', 'Sándalo'],
    season: 'Otoño / Invierno / Noche',
    occasion: 'Noches especiales, fiestas, eventos de impacto y seducción',
    intensity: 'Intensa'
  },
  '64': {
    family: 'Ámbar Vainilla',
    accords: ['avainillado', 'dulce', 'cacao', 'cálido especiado', 'ámbar', 'atalcado', 'almizclado'],
    topNotes: ['Azúcar', 'Frutos rojos', 'Mandarina'],
    heartNotes: ['Vainilla', 'Cacao', 'Notas especiadas', 'Rosa'],
    baseNotes: ['Haba tonka', 'Ámbar', 'Almizcle', 'Notas amaderadas'],
    season: 'Otoño / Invierno / Todo el año',
    occasion: 'Citas acogedoras, salidas nocturnas y firma gourmand moderna',
    intensity: 'Intensa'
  },
  '65': {
    family: 'Ámbar Amaderada',
    accords: ['cálido especiado', 'canela', 'avainillado', 'aromático', 'dulce', 'lavanda', 'cuero', 'afrutado'],
    topNotes: ['Martini de manzana', 'Hojas de violeta', 'Albahaca', 'Mandarina'],
    heartNotes: ['Canela', 'Lavanda', 'Jengibre', 'Flor de azahar'],
    baseNotes: ['Vainilla', 'Ámbar', 'Cuero', 'Almizcle'],
    season: 'Otoño / Invierno / Noche',
    occasion: 'Fiestas nocturnas, salidas juveniles y citas',
    intensity: 'Intensa'
  },
  '66': {
    family: 'Aromática Fougère',
    accords: ['lavanda', 'cítrico', 'almizclado', 'floral blanco', 'aromático', 'fresco especiado', 'ámbar'],
    topNotes: ['Bergamota', 'Neroli'],
    heartNotes: ['Lavanda'],
    baseNotes: ['Almizcle', 'Haba tonka', 'Ámbar'],
    season: 'Todo el año / Firma nicho',
    occasion: 'Uso diario sofisticado, oficina ejecutiva y minimalismo de lujo',
    intensity: 'Moderada'
  },
  '67': {
    family: 'Ámbar Floral',
    accords: ['floral blanco', 'cítrico', 'dulce', 'ámbar', 'avainillado', 'afrutado', 'almizclado'],
    topNotes: ['Pera', 'Mandarina', 'Bergamota'],
    heartNotes: ['Flor de azahar', 'Neroli', 'Jazmín Sambac'],
    baseNotes: ['Vainilla Bourbon', 'Ámbar', 'Almizcle blanco', 'Benjuí'],
    season: 'Todo el año / Primavera y Noche',
    occasion: 'Uso diario elegante, reuniones, citas y eventos sociales',
    intensity: 'Intensa'
  },
  '68': {
    family: 'Floral Frutal',
    accords: ['cítrico', 'floral', 'floral blanco', 'verde', 'fresco', 'afrutado', 'aromático'],
    topNotes: ['Manzano en flor', 'Camelia', 'Mandarina', 'Grosellas negras'],
    heartNotes: ['Limón', 'Madreselva', 'Pomelo', 'Rosa', 'Lirio', 'Menta', 'Violeta'],
    baseNotes: ['Magnolia', 'Jazmín', 'Cedro', 'Sándalo', 'Cuero'],
    season: 'Primavera / Verano / Días soleados',
    occasion: 'Uso diario fresco, universidad, oficina y aire libre',
    intensity: 'Moderada'
  },
  '69': {
    family: 'Aromática Frutal',
    accords: ['afrutado', 'verde', 'dulce', 'almizclado', 'aromático', 'fresco'],
    topNotes: ['Ruibarbo'],
    heartNotes: ['Frutos rojos'],
    baseNotes: ['Almizcle blanco'],
    season: 'Primavera / Verano / Clima cálido',
    occasion: 'Días soleados, brunch, estilo refinado y frescura de autor',
    intensity: 'Moderada'
  },
  '70': {
    family: 'Floral Frutal',
    accords: ['floral', 'cítrico', 'rosas', 'amaderado', 'fresco', 'violeta', 'almizclado'],
    topNotes: ['Flor del cerezo', 'Mandarina', 'Bergamota'],
    heartNotes: ['Rosa', 'Violeta', 'Lila'],
    baseNotes: ['Bambú', 'Almizcle', 'Sándalo'],
    season: 'Primavera / Verano',
    occasion: 'Uso diario romántico, oficina y paseos diurnos',
    intensity: 'Moderada'
  },
  '71': {
    family: 'Ámbar Vainilla Gourmand',
    accords: ['cacao', 'dulce', 'avainillado', 'cálido especiado', 'ámbar', 'amaderado', 'caramelo'],
    topNotes: ['Chocolate', 'Cacao', 'Bergamota', 'Canela'],
    heartNotes: ['Caramelo', 'Avellana', 'Leche', 'Jazmín'],
    baseNotes: ['Vainilla', 'Haba tonka', 'Ámbar', 'Sándalo', 'Almizcle'],
    season: 'Otoño / Invierno / Noche',
    occasion: 'Citas nocturnas, eventos especiales y amantes del gourmand de lujo',
    intensity: 'Intensa'
  },
  '72': {
    family: 'Aromática Acuática',
    accords: ['aromático', 'marino', 'verde', 'fresco especiado', 'lavanda', 'amaderado'],
    topNotes: ['Agua de mar', 'Lavanda', 'Menta', 'Notas verdes', 'Romero', 'Calone', 'Cilantro'],
    heartNotes: ['Sándalo', 'Neroli', 'Geranio', 'Jazmín'],
    baseNotes: ['Almizcle', 'Musgo de roble', 'Cedro', 'Tabaco', 'Ámbar gris'],
    season: 'Primavera / Verano / Calor',
    occasion: 'Uso diario refrescante, deporte, oficina y playa',
    intensity: 'Moderada'
  },
  '73': {
    family: 'Aromática Fougère',
    accords: ['aromático', 'amaderado', 'fresco especiado', 'lavanda', 'cítrico', 'verde', 'cuero'],
    topNotes: ['Lavanda', 'Limón', 'Bergamota', 'Romero', 'Menta', 'Verbena', 'Albahaca'],
    heartNotes: ['Enebro', 'Cilantro', 'Canela', 'Clavel', 'Jazmín'],
    baseNotes: ['Musgo de roble', 'Cuero', 'Agujas de pino', 'Sándalo', 'Vetiver', 'Pachulí', 'Cedro', 'Ámbar'],
    season: 'Todo el año / Noche',
    occasion: 'Eventos clásicos, reuniones de carácter y salidas nocturnas',
    intensity: 'Intensa'
  },
  '74': {
    family: 'Aromática Fougère',
    accords: ['aromático', 'fresco especiado', 'verde', 'cítrico', 'lavanda', 'amaderado', 'floral'],
    topNotes: ['Lavanda', 'Limón', 'Bergamota', 'Mandarina'],
    heartNotes: ['Salvia', 'Enebro', 'Albahaca', 'Geranio', 'Cilantro', 'Jazmín', 'Flor de azahar', 'Lirio de los valles'],
    baseNotes: ['Sándalo', 'Vetiver', 'Almizcle', 'Palo de rosa', 'Ámbar'],
    season: 'Primavera / Verano / Todo el año',
    occasion: 'Oficina, negocios, uso diario pulcro y eventos formales',
    intensity: 'Moderada'
  },
  '75': {
    family: 'Amaderada Acuática',
    accords: ['amaderado', 'marino', 'aromático', 'salado', 'ámbar', 'ahumado', 'cuero'],
    topNotes: ['Salvia', 'Romero', 'Cítricos'],
    heartNotes: ['Sal de mar', 'Notas marinas', 'Cashmeran', 'Pachulí', 'Maderas oscuras'],
    baseNotes: ['Humo', 'Amberwood', 'Cuero', 'Haba tonka', 'Vainilla de Madagascar'],
    season: 'Todo el año / Tardes y Noches',
    occasion: 'Salidas elegantes, cenas frente al mar y firma masculina moderna',
    intensity: 'Intensa'
  },
  '76': {
    family: 'Aromática Fougère',
    accords: ['afrutado', 'dulce', 'aromático', 'lavanda', 'amaderado', 'fresco especiado', 'cítrico'],
    topNotes: ['Lavanda', 'Piña', 'Bergamota', 'Verbena'],
    heartNotes: ['Manzana roja', 'Frutos rojos', 'Musgo de roble', 'Geranio', 'Rosa'],
    baseNotes: ['Haba tonka', 'Sándalo'],
    season: 'Todo el año / Versátil',
    occasion: 'Oficina ejecutiva, citas y firma personal diaria',
    intensity: 'Moderada'
  },
  '77': {
    family: 'Ámbar Amaderada',
    accords: ['oud', 'cálido especiado', 'fresco especiado', 'amaderado', 'lavanda', 'almizclado', 'pachulí'],
    topNotes: ['Azafrán', 'Nuez moscada', 'Lavanda'],
    heartNotes: ['Madera de oud', 'Pachulí'],
    baseNotes: ['Madera de oud', 'Pachulí', 'Almizcle'],
    season: 'Otoño / Invierno / Noche',
    occasion: 'Eventos de gala, noche de lujo e impacto árabe',
    intensity: 'Intensa'
  },
  '78': {
    family: 'Aromática Especiada',
    accords: ['avainillado', 'aromático', 'cálido especiado', 'lavanda', 'amaderado', 'cítrico', 'balsámico'],
    topNotes: ['Cardamomo', 'Bergamota', 'Ruibarbo', 'Limón'],
    heartNotes: ['Lavanda', 'Pachulí', 'Cedro', 'Geranio'],
    baseNotes: ['Vainilla', 'Bálsamo de Tolú', 'Vetiver de Haití'],
    season: 'Otoño / Invierno / Noche',
    occasion: 'Fiestas nocturnas, salidas modernas y citas seductoras',
    intensity: 'Intensa'
  },
  '79': {
    family: 'Aromática Verde',
    accords: ['aromático', 'verde', 'cítrico', 'fresco especiado', 'aldehídico', 'marino', 'amaderado'],
    topNotes: ['Menta', 'Aldehídos', 'Lavanda', 'Bergamota', 'Mandarina', 'Limón', 'Neroli'],
    heartNotes: ['Notas marinas', 'Jengibre', 'Jazmín', 'Geranio', 'Rosa', 'Ciclamen', 'Palo de rosa'],
    baseNotes: ['Almizcle', 'Sándalo', 'Cedro', 'Madera de gaiac', 'Ámbar'],
    season: 'Primavera / Verano / Calor',
    occasion: 'Deporte, gimnasio, uso diario activo y mañanas soleadas',
    intensity: 'Moderada'
  },
  '80': {
    family: 'Aromática',
    accords: ['verde', 'cítrico', 'afrutado', 'almizclado', 'amaderado', 'fresco', 'ozónico'],
    topNotes: ['Bergamota', 'Mandarina'],
    heartNotes: ['Té verde', 'Grosellas negras'],
    baseNotes: ['Almizcle', 'Petit grain', 'Sándalo', 'Notas verdes'],
    season: 'Primavera / Verano / Todo el año',
    occasion: 'Alta etiqueta diurna, negocios, viajes y frescura nicho alpina',
    intensity: 'Intensa'
  },
  '81': {
    family: 'Cuero',
    accords: ['cuero', 'afrutado', 'ahumado', 'dulce', 'cálido especiado', 'ámbar', 'amaderado'],
    topNotes: ['Frambuesa', 'Azafrán', 'Tomillo'],
    heartNotes: ['Olíbano', 'Jazmín'],
    baseNotes: ['Cuero', 'Gamuza', 'Notas amaderadas', 'Ámbar'],
    season: 'Otoño / Invierno / Noche',
    occasion: 'Eventos exclusivos, cenas nocturnas y presencia de máximo carácter',
    intensity: 'Intensa'
  },
  '82': {
    family: 'Amaderada Aromática',
    accords: ['afrutado', 'aromático', 'tabaco', 'cálido especiado', 'dulce', 'lavanda', 'fresco'],
    topNotes: ['Manzana roja', 'Cardamomo', 'Bergamota'],
    heartNotes: ['Lavanda', 'Geranio', 'Salvia'],
    baseNotes: ['Tabaco', 'Pachulí', 'Vetiver de Haití'],
    season: 'Todo el año / Atardecer y Noche',
    occasion: 'Citas románticas, fiestas al atardecer y salidas con estilo italiano',
    intensity: 'Intensa'
  },
  '83': {
    family: 'Ámbar Vainilla',
    accords: ['dulce', 'afrutado', 'avainillado', 'ámbar', 'almizclado', 'coco', 'atalcado'],
    topNotes: ['Pitahaya', 'Frutos rojos', 'Piña'],
    heartNotes: ['Agua de coco', 'Orquídea de vainilla', 'Ambreta'],
    baseNotes: ['Praliné', 'Almizcle', 'Amberwood', 'Musgo'],
    season: 'Todo el año / Primavera y Verano',
    occasion: 'Salidas casuales, citas románticas, uso diario dulce y juvenil',
    intensity: 'Moderada'
  },
  '84': {
    family: 'Ámbar Amaderada',
    accords: ['amaderado', 'oud', 'cálido especiado', 'aromático', 'avainillado', 'ámbar', 'balsámico'],
    topNotes: ['Cardamomo', 'Palo de rosa', 'Pimienta de Sichuan'],
    heartNotes: ['Madera de oud', 'Sándalo', 'Vetiver'],
    baseNotes: ['Haba tonka', 'Vainilla', 'Ámbar'],
    season: 'Otoño / Invierno / Noche',
    occasion: 'Eventos de etiqueta, reuniones ejecutivas, cenas de lujo y firma nicho',
    intensity: 'Intensa'
  },
  '85': {
    family: 'Cuero',
    accords: ['cuero', 'cálido especiado', 'floral blanco', 'ámbar', 'pachulí', 'ahumado', 'musgoso'],
    topNotes: ['Cardamomo', 'Azafrán', 'Pimienta negra'],
    heartNotes: ['Cuero negro', 'Jazmín Sambac', 'Hojas de violeta'],
    baseNotes: ['Ámbar', 'Musgo de roble', 'Pachulí'],
    season: 'Otoño / Invierno / Noche',
    occasion: 'Salidas nocturnas, citas de alto impacto, chaqueta de cuero y eventos elegantes',
    intensity: 'Intensa'
  },
  '86': {
    family: 'Amaderada Acuática',
    accords: ['verde', 'afrutado', 'acuático', 'floral', 'fresco', 'almizclado', 'amaderado'],
    topNotes: ['Manzana verde', 'Hojas verdes', 'Bergamota'],
    heartNotes: ['Flor de loto', 'Mimosa', 'Notas marinas'],
    baseNotes: ['Almizcle', 'Cedro', 'Musgo de roble', 'Ámbar'],
    season: 'Primavera / Verano / Calor',
    occasion: 'Uso diario, playa, gimnasio, universidad y días calurosos',
    intensity: 'Moderada'
  },
  '87': {
    family: 'Aromática Fougère',
    accords: ['aromático', 'fresco especiado', 'amaderado', 'afrutado', 'ámbar', 'cítrico', 'verde'],
    topNotes: ['Manzana verde', 'Jengibre', 'Bergamota'],
    heartNotes: ['Salvia', 'Bayas de enebro', 'Geranio'],
    baseNotes: ['Amberwood', 'Haba tonka', 'Cedro', 'Vetiver', 'Olíbano'],
    season: 'Todo el año / Versátil',
    occasion: 'Oficina, salidas nocturnas, citas y fragancia firma todoterreno',
    intensity: 'Intensa'
  },
  '88': {
    family: 'Ámbar Especiada',
    accords: ['cálido especiado', 'caramelo', 'dulce', 'ámbar', 'amaderado', 'aromático'],
    topNotes: ['Cardamomo', 'Jengibre', 'Bergamota'],
    heartNotes: ['Caramelo', 'Lavanda', 'Canela'],
    baseNotes: ['Amberwood', 'Vainilla Bourbon', 'Vetiver'],
    season: 'Otoño / Invierno / Noche',
    occasion: 'Citas románticas, fiestas nocturnas, eventos sociales y seducción',
    intensity: 'Intensa'
  },
  '89': {
    family: 'Aromática Frutal',
    accords: ['afrutado', 'acuático', 'verde', 'aromático', 'fresco', 'ozónico', 'amaderado'],
    topNotes: ['Mango', 'Hojas de higuera', 'Aire de montaña'],
    heartNotes: ['Salvia blanca', 'Bayas de enebro', 'Albahaca'],
    baseNotes: ['Pepino', 'Cedro', 'Almizcle', 'Ámbar'],
    season: 'Primavera / Verano / Todo el año',
    occasion: 'Uso diario juvenil, salidas casuales, días soleados y citas frescas',
    intensity: 'Moderada'
  },
  '90': {
    family: 'Ámbar Amaderada',
    accords: ['dulce', 'cálido especiado', 'cítrico', 'aromático', 'canela', 'balsámico', 'ámbar'],
    topNotes: ['Limón', 'Salvia', 'Caléndula'],
    heartNotes: ['Praliné', 'Canela', 'Cardamomo negro', 'Bálsamo de Tolú'],
    baseNotes: ['Ámbar negro', 'Pachulí', 'Palo de rosa', 'Ébano'],
    season: 'Otoño / Invierno / Noche',
    occasion: 'Fiestas nocturnas, conciertos, citas magnéticas y estilo rebelde',
    intensity: 'Intensa'
  },
  '91': {
    family: 'Amaderada Especiada',
    accords: ['cítrico', 'cálido especiado', 'amaderado', 'avainillado', 'aromático', 'fresco especiado', 'rosas'],
    topNotes: ['Mandarina', 'Pimienta negra', 'Limón', 'Romero'],
    heartNotes: ['Pimienta', 'Geranio', 'Rosa'],
    baseNotes: ['Vainilla', 'Haba tonka', 'Sándalo', 'Cedro', 'Pachulí', 'Musgo de roble'],
    season: 'Otoño / Invierno / Noche',
    occasion: 'Citas apasionadas, salidas nocturnas, fiestas y seducción intensa',
    intensity: 'Intensa'
  },
  '92': {
    family: 'Amaderada Especiada',
    accords: ['cítrico', 'aldehídico', 'marino', 'aromático', 'avainillado', 'dulce', 'ámbar'],
    topNotes: ['Naranja', 'Notas marinas', 'Aldehídos', 'Mandarina'],
    heartNotes: ['Pimienta', 'Neroli', 'Cedro'],
    baseNotes: ['Haba tonka', 'Vainilla', 'Almizcle blanco', 'Ámbar', 'Vetiver'],
    season: 'Todo el año / Primavera y Verano',
    occasion: 'Oficina, deporte de lujo, uso diario versátil y salidas elegantes',
    intensity: 'Intensa'
  },
  '93': {
    family: 'Aromática Frutal',
    accords: ['afrutado', 'cítrico', 'dulce', 'avainillado', 'ámbar', 'almizclado', 'fresco'],
    topNotes: ['Naranja', 'Bergamota', 'Limón'],
    heartNotes: ['Notas frutales', 'Melón', 'Piña'],
    baseNotes: ['Vainilla', 'Almizcle blanco', 'Ámbar'],
    season: 'Todo el año / Día y Noche',
    occasion: 'Eventos sociales, fiestas, uso firma de alta proyección y cumplidos',
    intensity: 'Intensa'
  },
  '94': {
    family: 'Ámbar',
    accords: ['avainillado', 'ámbar', 'cálido especiado', 'dulce', 'ahumado', 'lavanda', 'balsámico'],
    topNotes: ['Pimienta rosa', 'Limón'],
    heartNotes: ['Incienso', 'Lavanda'],
    baseNotes: ['Vainilla', 'Haba tonka', 'Ámbar'],
    season: 'Otoño / Invierno / Noche',
    occasion: 'Salidas nocturnas, citas magnéticas, triunfos y clima fresco',
    intensity: 'Intensa'
  },
  '95': {
    family: 'Floral Frutal',
    accords: ['cítrico', 'amaderado', 'afrutado', 'fresco', 'verde', 'aromático', 'almizclado'],
    topNotes: ['Limón siciliano', 'Manzana verde', 'Cedro', 'Campanilla'],
    heartNotes: ['Bambú', 'Jazmín', 'Rosa blanca'],
    baseNotes: ['Cedro', 'Almizcle', 'Ámbar'],
    season: 'Primavera / Verano / Días soleados',
    occasion: 'Uso diario fresco, playa, oficina y paseos al aire libre',
    intensity: 'Moderada'
  },
  '96': {
    family: 'Ámbar Floral',
    accords: ['rosas', 'floral', 'atalcado', 'avainillado', 'dulce', 'iris', 'amaderado'],
    topNotes: ['Iris', 'Peonía', 'Lirio de los valles'],
    heartNotes: ['Rosa', 'Durazno', 'Albaricoque'],
    baseNotes: ['Vainilla', 'Almizcle', 'Haba tonka', 'Sándalo', 'Benjuí'],
    season: 'Primavera / Todo el año',
    occasion: 'Citas románticas, bodas, eventos elegantes y uso diario sofisticado',
    intensity: 'Intensa'
  },
  '97': {
    family: 'Amaderada Especiada',
    accords: ['ámbar', 'cálido especiado', 'tabaco', 'aromático', 'cítrico', 'amaderado', 'dulce'],
    topNotes: ['Pomelo', 'Cilantro', 'Albahaca'],
    heartNotes: ['Cardamomo', 'Jengibre', 'Flor de azahar'],
    baseNotes: ['Ámbar', 'Tabaco', 'Cedro'],
    season: 'Otoño / Invierno / Noche',
    occasion: 'Cenas románticas, traje formal, citas íntimas y eventos nocturnos',
    intensity: 'Intensa'
  },
  '98': {
    family: 'Ámbar Floral',
    accords: ['cálido especiado', 'avainillado', 'fresco especiado', 'amaderado', 'aromático', 'afrutado', 'lavanda'],
    topNotes: ['Manzana', 'Lavanda', 'Bergamota', 'Mandarina'],
    heartNotes: ['Geranio', 'Violeta', 'Jazmín'],
    baseNotes: ['Vainilla', 'Cardamomo', 'Sándalo', 'Pimienta', 'Madera de gaiac', 'Pachulí'],
    season: 'Otoño / Invierno / Noche',
    occasion: 'Gala, reuniones de alto nivel, citas exclusivas y alta perfumería nicho',
    intensity: 'Intensa'
  },
  '99': {
    family: 'Ámbar Amaderada',
    accords: ['ámbar', 'avainillado', 'cálido especiado', 'ahumado', 'balsámico', 'dulce', 'aromático'],
    topNotes: ['Lavanda', 'Cardamomo', 'Pimienta negra'],
    heartNotes: ['Incienso', 'Pachulí'],
    baseNotes: ['Vainilla', 'Haba tonka'],
    season: 'Otoño / Invierno / Noche',
    occasion: 'Noches intensas, fiestas exclusivas y máxima fijación nocturna',
    intensity: 'Intensa'
  },
  '100': {
    family: 'Aromática Fougère',
    accords: ['ámbar', 'cítrico', 'fresco especiado', 'aromático', 'acuático', 'almizclado', 'ahumado'],
    topNotes: ['Bergamota de Calabria', 'Notas acuáticas', 'Pomelo', 'Hojas de higuera'],
    heartNotes: ['Ambroxan', 'Pimienta negra', 'Pachulí', 'Hojas de violeta', 'Papiro'],
    baseNotes: ['Incienso', 'Almizcle', 'Haba tonka', 'Azafrán'],
    season: 'Todo el año / Versátil',
    occasion: 'Oficina, uso diario elegante, salidas nocturnas y fragancia firma',
    intensity: 'Intensa'
  },
  '101': {
    family: 'Aromática Verde',
    accords: ['aromático', 'verde', 'fresco especiado', 'amaderado', 'afrutado', 'fresco', 'lavanda'],
    topNotes: ['Manzana verde', 'Menta', 'Lavanda', 'Pomelo', 'Albahaca'],
    heartNotes: ['Salvia', 'Geranio', 'Clavel', 'Jazmín'],
    baseNotes: ['Abeto', 'Cedro', 'Pachulí'],
    season: 'Primavera / Verano / Todo el año',
    occasion: 'Uso diario limpio, oficina, universidad y actividades al aire libre',
    intensity: 'Moderada'
  },
  '102': {
    family: 'Cuero',
    accords: ['dulce', 'cacao', 'café', 'cálido especiado', 'cuero', 'amaderado', 'cítrico'],
    topNotes: ['Bergamota', 'Mirto'],
    heartNotes: ['Avellana', 'Chocolate', 'Café tostado'],
    baseNotes: ['Cuero', 'Cedro'],
    season: 'Otoño / Invierno / Noche',
    occasion: 'Cenas elegantes, citas románticas, eventos formales y estilo italiano',
    intensity: 'Intensa'
  },
  '103': {
    family: 'Chipre Floral',
    accords: ['miel', 'dulce', 'floral blanco', 'cítrico', 'pachulí', 'caramelo', 'balsámico'],
    topNotes: ['Naranja sanguina', 'Mandarina'],
    heartNotes: ['Miel', 'Gardenia', 'Flor de azahar', 'Jazmín', 'Durazno'],
    baseNotes: ['Cera de abeja', 'Caramelo', 'Pachulí', 'Regaliz'],
    season: 'Otoño / Invierno / Noche',
    occasion: 'Fiestas nocturnas, citas seductoras y eventos donde destacar',
    intensity: 'Intensa'
  },
  '104': {
    family: 'Aromática Fougère',
    accords: ['avainillado', 'aromático', 'lavanda', 'anisado', 'dulce', 'almizclado', 'fresco especiado'],
    topNotes: ['Absenta', 'Anís', 'Hinojo'],
    heartNotes: ['Lavanda'],
    baseNotes: ['Vainilla negra', 'Almizcle'],
    season: 'Otoño / Invierno / Noche',
    occasion: 'Fiestas VIP, discoteca, citas nocturnas y salidas con amigos',
    intensity: 'Intensa'
  },
  '105': {
    family: 'Chipre Floral',
    accords: ['floral', 'avainillado', 'cítrico', 'rosas', 'fresco', 'dulce', 'atalcado'],
    topNotes: ['Bergamota', 'Almendra amarga'],
    heartNotes: ['Peonía', 'Ylang-ylang'],
    baseNotes: ['Vainilla', 'Cumarina'],
    season: 'Primavera / Verano / Todo el año',
    occasion: 'Citas románticas, uso diario femenino, brunch y ocasiones especiales',
    intensity: 'Intensa'
  },
  '106': {
    family: 'Ámbar Aromática',
    accords: ['ámbar', 'aromático', 'floral blanco', 'marino', 'mineral', 'fresco especiado', 'afrutado'],
    topNotes: ['Salvia esclarea', 'Frutos rojos', 'Bergamota'],
    heartNotes: ['Jazmín egipcio', 'Notas marinas', 'Canela'],
    baseNotes: ['Ámbar', 'Notas minerales', 'Ámbar gris'],
    season: 'Todo el año / Noche',
    occasion: 'Salidas nocturnas, eventos sociales, citas magnéticas y alta proyección',
    intensity: 'Intensa'
  },
  '107': {
    family: 'Aromática Acuática',
    accords: ['afrutado', 'cítrico', 'acuático', 'aromático', 'fresco especiado', 'dulce', 'ámbar'],
    topNotes: ['Manzana', 'Bergamota', 'Limón', 'Canela'],
    heartNotes: ['Notas marinas', 'Ciruela', 'Flor de azahar', 'Cardamomo'],
    baseNotes: ['Ámbar gris', 'Almizcle', 'Madera flotante', 'Pachulí'],
    season: 'Primavera / Verano / Todo el año',
    occasion: 'Uso diario versátil, días soleados, fiestas, oficina y cumplidos garantizados',
    intensity: 'Intensa'
  },
  '108': {
    family: 'Amaderada Floral',
    accords: ['floral blanco', 'avainillado', 'cálido especiado', 'amaderado', 'cítrico', 'ámbar', 'atalcado'],
    topNotes: ['Pimienta negra', 'Bergamota de Calabria'],
    heartNotes: ['Flor de azahar de Túnez'],
    baseNotes: ['Vainilla Bourbon', 'Ámbar', 'Pachulí', 'Notas amaderadas'],
    season: 'Otoño / Invierno / Noche',
    occasion: 'Citas elegantes, salidas nocturnas, eventos formales y fragancia firma intensa',
    intensity: 'Intensa'
  },
  '109': {
    family: 'Aromática Especiada',
    accords: ['cálido especiado', 'dulce', 'avainillado', 'ámbar', 'canela', 'amaderado', 'afrutado'],
    topNotes: ['Canela', 'Nuez moscada', 'Bergamota'],
    heartNotes: ['Dátiles', 'Praliné', 'Nardos', 'Mahonia'],
    baseNotes: ['Vainilla', 'Haba tonka', 'Amberwood', 'Mirra', 'Benjuí', 'Akigalawood'],
    season: 'Otoño / Invierno / Noche',
    occasion: 'Noches frías, fiestas de gala, citas seductoras y perfumería árabe de impacto',
    intensity: 'Intensa'
  },
  '110': {
    family: 'Ámbar Vainilla',
    accords: ['dulce', 'afrutado', 'ozónico', 'avainillado', 'ámbar', 'almizclado', 'fresco'],
    topNotes: ['Bergamota', 'Notas verdes'],
    heartNotes: ['Melón', 'Piña', 'Notas dulces', 'Ámbar'],
    baseNotes: ['Almizcle', 'Vainilla', 'Notas amaderadas'],
    season: 'Todo el año / Día y Noche',
    occasion: 'Eventos especiales, fiestas, uso firma de lujo y máxima estela',
    intensity: 'Intensa'
  },
  '111': {
    family: 'Ámbar Floral',
    accords: ['almendrado', 'ámbar', 'amaderado', 'cálido especiado', 'animálico', 'dulce'],
    topNotes: ['Almendra amarga', 'Azafrán'],
    heartNotes: ['Jazmín egipcio', 'Cedro'],
    baseNotes: ['Ámbar gris', 'Notas amaderadas', 'Almizcle'],
    season: 'Otoño / Invierno / Noche',
    occasion: 'Eventos de gala, noches especiales, estela intensa de lujo',
    intensity: 'Extrema'
  },
  '112': {
    family: 'Amaderada Aromática',
    accords: ['coco', 'avainillado', 'dulce', 'amaderado', 'cítrico', 'aromático'],
    topNotes: ['Bergamota'],
    heartNotes: ['Coco'],
    baseNotes: ['Haba tonka'],
    season: 'Primavera / Verano / Todo el año',
    occasion: 'Salidas casuales, citas de verano, uso diario seductor',
    intensity: 'Intensa'
  },
  '113': {
    family: 'Ámbar Fougère',
    accords: ['cítrico', 'aromático', 'café', 'cálido especiado', 'amaderado', 'verde'],
    topNotes: ['Bergamota de Calabria'],
    heartNotes: ['Café'],
    baseNotes: ['Vetiver'],
    season: 'Todo el año / Día y Noche',
    occasion: 'Estilo urbano moderno, salidas nocturnas y uso diario con carácter',
    intensity: 'Intensa'
  },
  '114': {
    family: 'Cítrica Aromática',
    accords: ['cítrico', 'fresco especiado', 'aromático', 'verde', 'ámbar', 'cálido especiado'],
    topNotes: ['Cidra', 'Bergamota de Calabria', 'Naranja siciliana'],
    heartNotes: ['Jengibre nigeriano', 'Neroli de Túnez', 'Canela de Ceilán'],
    baseNotes: ['Té negro chino', 'Ambroxan', 'Incienso de olíbano', 'Madera de gaiac'],
    season: 'Primavera / Verano / Todo el año',
    occasion: 'Reuniones ejecutivas, eventos de lujo, firma personal elegante',
    intensity: 'Intensa'
  },
  '115': {
    family: 'Ámbar Aromática',
    accords: ['avainillado', 'aromático', 'dulce', 'ciruela', 'cálido especiado', 'ámbar', 'lavanda'],
    topNotes: ['Ciruela', 'Canela', 'Cardamomo', 'Bergamota'],
    heartNotes: ['Lavanda', 'Davana', 'Abrótano'],
    baseNotes: ['Haba tonka', 'Benjuí', 'Ambreta', 'Pachulí', 'Ládano'],
    season: 'Otoño / Invierno / Noche',
    occasion: 'Citas nocturnas, fiestas, máxima proyección y seducción',
    intensity: 'Extrema'
  },
  '116': {
    family: 'Floral Frutal',
    accords: ['floral', 'fresco', 'cítrico', 'acuático', 'rosa', 'amaderado'],
    topNotes: ['Yuzu', 'Granada', 'Acorde de hielo'],
    heartNotes: ['Peonía', 'Flor de loto', 'Magnolia'],
    baseNotes: ['Almizcle', 'Caoba', 'Ámbar'],
    season: 'Primavera / Verano / Día',
    occasion: 'Uso diario elegante, oficina, salidas frescas y luminosas',
    intensity: 'Moderada a Intensa'
  },
  '117': {
    family: 'Floral Frutal Gourmand',
    accords: ['dulce', 'avainillado', 'lactónico', 'coco', 'almizclado', 'atalcado'],
    topNotes: ['Lavanda', 'Pera', 'Bergamota'],
    heartNotes: ['Crema batida', 'Coco', 'Praliné', 'Orquídea de vainilla'],
    baseNotes: ['Almizcle', 'Notas amaderadas'],
    season: 'Todo el año / Día y Noche',
    occasion: 'Salidas juveniles, citas románticas, uso diario acogedor',
    intensity: 'Intensa'
  },
  '118': {
    family: 'Floral Frutal',
    accords: ['afrutado', 'floral', 'cítrico', 'dulce', 'fresco', 'almizclado'],
    topNotes: ['Membrillo', 'Pomelo'],
    heartNotes: ['Jacinto', 'Jazmín'],
    baseNotes: ['Almizcle', 'Iris', 'Cedro de Virginia', 'Ámbar'],
    season: 'Primavera / Verano / Todo el año',
    occasion: 'Eventos elegantes, oficina, citas de día y estilo sofisticado',
    intensity: 'Moderada a Intensa'
  },
  '119': {
    family: 'Amaderada Acuática',
    accords: ['verde', 'acuático', 'coco', 'aromático', 'salado', 'amaderado', 'fresco'],
    topNotes: ['Notas verdes', 'Notas acuáticas', 'Menta', 'Jengibre'],
    heartNotes: ['Agua de coco', 'Higo verde', 'Sal'],
    baseNotes: ['Sándalo', 'Haba tonka'],
    season: 'Primavera / Verano / Todo el año',
    occasion: 'Días soleados, vacaciones, salidas casuales y frescura tropical',
    intensity: 'Intensa'
  },
  '120': {
    family: 'Floral Acuática',
    accords: ['floral', 'acuático', 'aromático', 'floral blanco', 'afrutado', 'amaderado', 'fresco'],
    topNotes: ['Lirio', 'Melón', 'Osmanto', 'Rosa', 'Mandarina'],
    heartNotes: ['Lavanda', 'Lirio de los valles', 'Salvia', 'Flor de loto'],
    baseNotes: ['Almizcle', 'Sándalo', 'Ámbar', 'Vetiver', 'Vainilla'],
    season: 'Primavera / Verano / Todo el año',
    occasion: 'Uso diario fresco, oficina, salidas de día y elegancia limpia',
    intensity: 'Moderada a Intensa'
  },
  '121': {
    family: 'Aromática Acuática',
    accords: ['cítrico', 'fresco', 'verde', 'afrutado', 'aromático', 'especiado fresco', 'amaderado'],
    topNotes: ['Limón', 'Menta', 'Grosellas negras', 'Pimienta rosa'],
    heartNotes: ['Manzana', 'Incienso', 'Cedro'],
    baseNotes: ['Jengibre', 'Sándalo', 'Pachulí', 'Jazmín'],
    season: 'Primavera / Verano / Todo el año',
    occasion: 'Uso diario versátil, oficina, gimnasio y climas cálidos',
    intensity: 'Intensa'
  },
  '122': {
    family: 'Floral Frutal',
    accords: ['afrutado', 'fresco', 'dulce', 'cítrico', 'floral', 'tropical'],
    topNotes: ['Maracuyá', 'Toronja', 'Piña', 'Tangerina', 'Fresa'],
    heartNotes: ['Peonía', 'Orquídea de vainilla', 'Bayas rojas', 'Jazmín', 'Lirio de los valles'],
    baseNotes: ['Almizcle', 'Notas amaderadas', 'Musgo de roble'],
    season: 'Primavera / Verano / Todo el año',
    occasion: 'Uso diario vibrante, salidas de día, citas y clima tropical',
    intensity: 'Moderada a Intensa'
  },
  '123': {
    family: 'Amaderada Especiada',
    accords: ['cítrico', 'especiado cálido', 'aromático', 'dulce', 'amaderado', 'fresco'],
    topNotes: ['Limón', 'Jengibre', 'Lavanda', 'Menta'],
    heartNotes: ['Manzana', 'Enebro', 'Cardamomo guatemalteco', 'Geranio'],
    baseNotes: ['Haba tonka', 'Amberwood', 'Vetiver de Haití'],
    season: 'Todo el año / Otoño / Invierno',
    occasion: 'Salidas nocturnas, citas, fiestas y uso diario con carácter',
    intensity: 'Intensa'
  },
  '124': {
    family: 'Aromática Fougère',
    accords: ['aromático', 'amaderado', 'especiado fresco', 'herbal', 'cítrico', 'verde'],
    topNotes: ['Bayas de enebro', 'Lavanda', 'Albahaca', 'Bergamota', 'Limón'],
    heartNotes: ['Agujas de pino', 'Clavel', 'Salvia', 'Alcaravea', 'Geranio'],
    baseNotes: ['Cedro', 'Musgo de roble', 'Ámbar', 'Almizcle', 'Haba tonka'],
    season: 'Primavera / Otoño / Todo el año',
    occasion: 'Uso diario clásico, oficina, aire libre y frescura tradicional',
    intensity: 'Moderada a Intensa'
  },
  '125': {
    family: 'Floral Frutal Gourmand',
    accords: ['dulce', 'afrutado', 'rosa', 'cítrico', 'especiado suave', 'almizclado'],
    topNotes: ['Frutas confitadas', 'Naranja amarga', 'Limón'],
    heartNotes: ['Chicle (Bubble Gum)', 'Rosa de Bulgaria', 'Arándano', 'Durazno', 'Canela', 'Jengibre'],
    baseNotes: ['Almizcle', 'Ambroxan', 'Cedro'],
    season: 'Primavera / Verano / Todo el año',
    occasion: 'Uso diario juvenil, salidas casuales, citas divertidas y tardes soleadas',
    intensity: 'Moderada a Intensa'
  },
  '126': {
    family: 'Amaderada Especiada',
    accords: ['amaderado', 'cítrico', 'fresco', 'especiado cálido', 'verde', 'bálsamo'],
    topNotes: ['Bambú', 'Bergamota', 'Mandarina'],
    heartNotes: ['Sándalo', 'Almizcle blanco', 'Cedro'],
    baseNotes: ['Jengibre', 'Resina de abeto', 'Nuez moscada', 'Ámbar'],
    season: 'Primavera / Verano / Todo el año',
    occasion: 'Oficina, uso diario limpio, reuniones y días calurosos',
    intensity: 'Moderada'
  },
  '127': {
    family: 'Amaderada Aromática',
    accords: ['cítrico', 'vainilla', 'aromático', 'dulce', 'lavanda', 'afrutado', 'terroso'],
    topNotes: ['Lavanda', 'Cáscara de limón', 'Limón de Amalfi'],
    heartNotes: ['Lavanda', 'Manzana', 'Humo', 'Notas terrosas', 'Pachulí'],
    baseNotes: ['Vainilla', 'Lavanda', 'Vetiver'],
    season: 'Todo el año / Noche',
    occasion: 'Fiestas, salidas nocturnas, citas y uso diario moderno',
    intensity: 'Intensa'
  },
  '128': {
    family: 'Aromática Acuática Frutal',
    accords: ['acuático', 'tropical', 'afrutado', 'marino', 'fresco', 'dulce', 'amaderado'],
    topNotes: ['Melón', 'Algas marinas', 'Pera', 'Manzana', 'Ciruela', 'Sal marina'],
    heartNotes: ['Notas acuáticas', 'Hojas de laurel', 'Incienso', 'Musgo de roble'],
    baseNotes: ['Ámbar', 'Azúcar', 'Cedro'],
    season: 'Primavera / Verano / Todo el año',
    occasion: 'Playa, vacaciones, clima tropical y días soleados',
    intensity: 'Intensa'
  },
  '129': {
    family: 'Floral Frutal Gourmand',
    accords: ['dulce', 'afrutado', 'floral', 'ámbar', 'amaderado', 'cítrico'],
    topNotes: ['Nectarina', 'Grosellas negras', 'Clementina'],
    heartNotes: ['Orquídea silvestre', 'Flor de azahar'],
    baseNotes: ['Ámbar', 'Almizcle', 'Notas amaderadas'],
    season: 'Otoño / Invierno / Todo el año',
    occasion: 'Citas románticas, salidas nocturnas y uso diario femenino',
    intensity: 'Moderada a Intensa'
  },
  '130': {
    family: 'Ámbar Floral',
    accords: ['vainilla', 'floral blanco', 'dulce', 'especiado cálido', 'amaderado', 'ámbar'],
    topNotes: ['Azafrán', 'Tomillo', 'Mandarina'],
    heartNotes: ['Azucena', 'Ylang-ylang', 'Orquídea'],
    baseNotes: ['Vainilla', 'Haba tonka', 'Palo de rosa', 'Musgo de roble'],
    season: 'Otoño / Invierno / Noche',
    occasion: 'Citas nocturnas, eventos elegantes y ocasiones especiales',
    intensity: 'Intensa'
  },
  '131': {
    family: 'Floral Frutal Gourmand',
    accords: ['dulce', 'afrutado', 'atalcado', 'almizclado', 'floral', 'cítrico'],
    topNotes: ['Frambuesa', 'Pera', 'Toronja'],
    heartNotes: ['Orquídea de vainilla', 'Rosa', 'Lirio de los valles'],
    baseNotes: ['Malvavisco', 'Almizcle', 'Notas amaderadas'],
    season: 'Primavera / Otoño / Todo el año',
    occasion: 'Uso diario femenino, salidas casuales y citas románticas',
    intensity: 'Moderada a Intensa'
  },
  '132': {
    family: 'Floral Frutal Gourmand',
    accords: ['dulce', 'afrutado', 'tropical', 'vainilla', 'chocolate', 'almizclado'],
    topNotes: ['Kiwi', 'Lichi rojo', 'Membrillo'],
    heartNotes: ['Chocolate blanco', 'Cupcake', 'Orquídea', 'Jazmín'],
    baseNotes: ['Almizcle', 'Raíz de lirio', 'Notas amaderadas'],
    season: 'Otoño / Invierno / Todo el año',
    occasion: 'Uso diario juvenil, salidas casuales, citas y tardes frescas',
    intensity: 'Intensa'
  },
  '133': {
    family: 'Floral Frutal',
    accords: ['afrutado', 'floral', 'dulce', 'almizclado', 'fresco', 'amaderado'],
    topNotes: ['Zarzamora', 'Durazno', 'Flor de manzano'],
    heartNotes: ['Mimosa', 'Rosa silvestre', 'Nardos', 'Jazmín', 'Lirio de los valles'],
    baseNotes: ['Almizcle', 'Sándalo', 'Musgo de roble'],
    season: 'Primavera / Verano / Todo el año',
    occasion: 'Uso diario fresco, oficina, salidas de día y climas cálidos',
    intensity: 'Moderada'
  },
  '134': {
    family: 'Ámbar Floral',
    accords: ['vainilla', 'salado', 'ámbar', 'floral blanco', 'amaderado', 'cítrico'],
    topNotes: ['Jazmín de agua', 'Mandarina verde', 'Flor de jengibre'],
    heartNotes: ['Vainilla', 'Sal'],
    baseNotes: ['Ámbar gris', 'Madera de cachemira', 'Sándalo'],
    season: 'Todo el año / Primavera / Otoño',
    occasion: 'Citas, eventos de día y noche, uso diario con presencia',
    intensity: 'Intensa'
  },
  '135': {
    family: 'Floral Frutal',
    accords: ['afrutado', 'dulce', 'floral', 'vainilla', 'fresco', 'amaderado'],
    topNotes: ['Frambuesa', 'Pera', 'Mojito'],
    heartNotes: ['Orquídea', 'Nenúfar'],
    baseNotes: ['Vainilla', 'Sándalo'],
    season: 'Primavera / Verano / Todo el año',
    occasion: 'Uso diario alegre, oficina, salidas casuales y tardes soleadas',
    intensity: 'Moderada'
  },
  '136': {
    family: 'Amaderada Floral Almizcle',
    accords: ['aromático', 'tabaco', 'amaderado', 'especiado cálido', 'cítrico', 'fresco'],
    topNotes: ['Lavanda', 'Romero', 'Limón', 'Neroli'],
    heartNotes: ['Clavos de olor', 'Trébol blanco', 'Geranio'],
    baseNotes: ['Tabaco', 'Sándalo', 'Ámbar gris'],
    season: 'Otoño / Invierno / Todo el año',
    occasion: 'Oficina formal, reuniones, eventos elegantes y uso clásico diario',
    intensity: 'Intensa'
  },
  '137': {
    family: 'Ámbar Amaderada',
    accords: ['ámbar', 'especiado cálido', 'amaderado', 'aromático', 'lavanda', 'cítrico'],
    topNotes: ['Cardamomo', 'Tangerina', 'Bergamota'],
    heartNotes: ['Lavanda', 'Salvia', 'Hojas de violeta'],
    baseNotes: ['Benjuí', 'Cedro', 'Pachulí'],
    season: 'Otoño / Invierno / Noche',
    occasion: 'Fiestas, salidas nocturnas, citas y eventos de alto impacto',
    intensity: 'Muy Intensa'
  },
  '138': {
    family: 'Amaderada Aromática',
    accords: ['iris', 'atalcado', 'cítrico', 'aromático', 'vainilla', 'amaderado'],
    topNotes: ['Bergamota', 'Hojas de bergamota'],
    heartNotes: ['Iris', 'Esclarea', 'Aldehídos'],
    baseNotes: ['Haba tonka', 'Cedro'],
    season: 'Todo el año / Otoño / Invierno',
    occasion: 'Oficina elegante, citas nocturnas, cenas y eventos formales',
    intensity: 'Intensa'
  },
  'APAE-2154': {
    family: 'Floral Frutal',
    accords: ['floral', 'afrutado', 'fresco', 'dulce', 'acuático'],
    topNotes: ['Pera', 'Melón', 'Magnolia', 'Melocotón', 'Mandarina', 'Bergamota'],
    heartNotes: ['Jazmín', 'Lirio de los Valles', 'Nardo', 'Fresia', 'Rosa', 'Orquídea', 'Ciruela', 'Violeta'],
    baseNotes: ['Almizcle', 'Vainilla', 'Zarzamora', 'Cedro'],
    season: 'Primavera / Todo el año',
    occasion: 'Uso diario elegante, bodas, reuniones especiales',
    intensity: 'Intensa'
  },
  'APAE 2123': {
    family: 'Floral Acuática',
    accords: ['cítrico', 'acuático', 'verde', 'fresco especiado', 'floral'],
    topNotes: ['Limón de Amalfi', 'Menta', 'Peonía', 'Piña', 'Melocotón'],
    heartNotes: ['Jazmín Acuático', 'Lirio de los Valles', 'Calone', 'Fresia', 'Rosa'],
    baseNotes: ['Cedro de Virginia', 'Azúcar Moreno', 'Ládano Francés', 'Almizcle'],
    season: 'Primavera / Verano',
    occasion: 'Días soleados, oficina, frescura diaria',
    intensity: 'Moderada'
  },
  'APAE-3571': {
    family: 'Ámbar Floral',
    accords: ['floral', 'pachulí', 'dulce', 'atalcado', 'cálido especiado'],
    topNotes: ['Té', 'Bergamota', 'Osmanto'],
    heartNotes: ['Orquídea', 'Jazmín Sambac', 'Rosa Centifolia', 'Fresia', 'Flor de Azahar'],
    baseNotes: ['Pachulí', 'Almizcle', 'Vainilla'],
    season: 'Otoño / Invierno / Noche',
    occasion: 'Citas románticas, fiestas, eventos nocturnos',
    intensity: 'Intensa'
  },
  'NP-31519 ENS2': {
    family: 'Cítrica Aromática',
    accords: ['verde', 'cítrico', 'fresco especiado', 'aromático', 'herbal'],
    topNotes: ['Limón', 'Bergamota', 'Menta', 'Cáscara de Naranja', 'Ruibarbo'],
    heartNotes: ['Jazmín', 'Musgo de Roble', 'Hinojo', 'Almizcle', 'Clavel'],
    baseNotes: ['Té Verde', 'Musgo de Roble', 'Almizcle', 'Semillas de Apio', 'Alcaravea'],
    season: 'Primavera / Verano',
    occasion: 'Uso diario relajado, mañanas frescas, bienestar',
    intensity: 'Moderada'
  },
  'APAE-3605': {
    family: 'Ámbar Floral',
    accords: ['dulce', 'cacao', 'avainillado', 'afrutado', 'floral'],
    topNotes: ['Manzana', 'Nenúfar', 'Mandarina', 'Albaricoque'],
    heartNotes: ['Chocolate Negro', 'Guayaba', 'Flor de Tiaré', 'Nardo'],
    baseNotes: ['Vainilla', 'Ámbar', 'Notas Amaderadas'],
    season: 'Todo el año',
    occasion: 'Salidas casuales, citas juveniles, uso diario',
    intensity: 'Moderada'
  }
};

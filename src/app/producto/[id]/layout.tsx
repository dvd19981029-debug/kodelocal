import type { Metadata } from 'next';
import { INITIAL_PRODUCTS, ProductItem } from '@/lib/store';
import { prisma } from '@/lib/prisma';
import { getFragranceProfile } from '@/lib/fragranceProfiles';
import { getProductUrl, resolveTargetProductId } from '@/lib/productUrl';

async function getProductForSEO(id: string): Promise<ProductItem | null> {
  const targetId = resolveTargetProductId(id);
  const decoded = decodeURIComponent(targetId || '').toLowerCase().trim();
  const cleanDecoded = decoded.replace(/^prod-/, '').replace(/^esencia-/, '');
  const numericSku = cleanDecoded && /^\d+$/.test(cleanDecoded) ? String(parseInt(cleanDecoded, 10)) : '';

  try {
    if (process.env.DATABASE_URL && !process.env.DATABASE_URL.includes('placeholder')) {
      const dbProd = await prisma.product.findFirst({
        where: {
          OR: [
            { id: decoded },
            { sku: decoded },
            { barcode: decoded },
            ...(cleanDecoded ? [{ sku: cleanDecoded }] : []),
            ...(numericSku ? [{ sku: numericSku }] : []),
          ],
        },
        include: { category: true },
      });
      if (dbProd) {
        return {
          ...dbProd,
          sku: dbProd.sku || '',
          barcode: dbProd.barcode || '',
          officialName: dbProd.officialName || undefined,
          brand: dbProd.brand || undefined,
          gender: dbProd.gender || undefined,
          description: dbProd.description || undefined,
          puesto: (dbProd as any).puesto || undefined,
          supplier: (dbProd as any).supplier || undefined,
          imageUrl: dbProd.imageUrl || '/images/logo.png',
          minStock: Number(dbProd.minStock || 0),
          isAvailableOnline: Boolean(dbProd.isAvailableOnline),
          unit: dbProd.unit || 'Onza',
          category: dbProd.category?.name || 'Esencias para Perfume',
          price: Number(dbProd.price || 0),
          priceHalfOunce: dbProd.priceHalfOunce != null ? Number(dbProd.priceHalfOunce) : undefined,
          finishedPerfumePrice: dbProd.finishedPerfumePrice != null ? Number(dbProd.finishedPerfumePrice) : undefined,
          cost: Number(dbProd.cost || 0),
          stock: Number(dbProd.stock || 0),
        };
      }
    }
  } catch (err) {
    console.error('Error cargando producto para SEO:', err);
  }

  return INITIAL_PRODUCTS.find(p => {
    const pId = p.id.toLowerCase().trim();
    const pSku = String(p.sku || '').toLowerCase().trim();
    const pBarcode = String(p.barcode || '').toLowerCase().trim();
    const pCleanId = pId.replace(/^prod-/, '').replace(/^esencia-/, '');
    return (
      pId === decoded ||
      pSku === decoded ||
      pBarcode === decoded ||
      (cleanDecoded !== '' && (pCleanId === cleanDecoded || pSku === cleanDecoded || (numericSku !== '' && pSku === numericSku)))
    );
  }) || null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const product = await getProductForSEO(id);

  if (!product) {
    return {
      title: 'Distribuidora de Esencias Perfumería Fina',
      description: 'Distribuidora de esencias de perfumería fina, aromas químicos, botes de vidrio y materias primas en El Salvador. Entregas a domicilio a todo El Salvador o retiro en local.',
    };
  }

  const profile = getFragranceProfile(product);
  const notesText = profile?.topNotes?.length
    ? `Notas olfativas: ${profile.topNotes.join(', ')}. `
    : '';

  const displayName = product.officialName?.trim() || product.name;
  const isSticker = product.category === 'Stickers' || String(product.id || '').startsWith('sticker-');
  const isBottle = !isSticker && (product.category?.toLowerCase().includes('bote') || product.name.toLowerCase().includes('bote'));
  const isEssence = product.category === 'Esencias para Perfume';
  const isDipropilenglicol = product.id.includes('dipropilenglicol') || product.name.toLowerCase().includes('dipropilenglicol');
  const isGalaxolide = product.id.includes('galaxolide') || product.name.toLowerCase().includes('galaxolide');
  const isEtilenBrasilato = product.id.includes('etilen-brasilato') || product.name.toLowerCase().includes('etilen brasilato');
  const isGiftBox = product.id.includes('caja-') || product.name.toLowerCase().includes('caja');
  const isFestiveBox = product.id === 'caja-regalo-edicion-fiestas';
  const isFixativeOrSolvent = isDipropilenglicol || isGalaxolide || isEtilenBrasilato;

  const title = isSticker
    ? `${product.name} - Etiqueta Adhesiva para Frasco de Perfume`
    : isBottle
    ? `${displayName} - Frasco de Vidrio para Perfume`
    : isEssence
    ? `${displayName} - Esencia de Perfumería Fina`
    : isDipropilenglicol
    ? `Fijador / Humectante (20 ml) - MP-191 Dipropilenglicol (DPG)`
    : isGalaxolide
    ? `Fijador Almizclado (20 ml) - Galaxolide 50% DEP`
    : isEtilenBrasilato
    ? `Fijador Almizclado Puro (20 ml) - MP-0501 Etilen Brasilato 100%`
    : isFestiveBox
    ? `Caja de Regalo Edición Fiestas para Perfume 100ml - Empaque de Presentación`
    : isGiftBox
    ? `${displayName} para Frasco de Perfume 100ml - Empaque y Envíos`
    : `${displayName} - Insumos y Fijadores para Perfumería`;

  const fullSocialTitle = `${title} | Aromaniak SV`;

  const description = isSticker
    ? (product.description || `${product.name} con notas olfativas, casa inspirada y nombre inspirado en ${displayName}. Etiqueta adhesiva de 5.3 x 5.0 cm para frasco de perfume.`)
    : isBottle
    ? `${displayName} con atomizador para envasado y perfumería. Envases de vidrio disponibles en El Salvador. Entregas a domicilio a todo El Salvador o retiro en local.`
    : isEssence
    ? `Esencia concentrada ${displayName} para elaboración de fragancias y perfumería fina. ${notesText}Venta por onza y media onza. Entregas a domicilio a todo El Salvador o retiro en local.`
    : isDipropilenglicol
    ? `MP-191 Dipropilenglicol (DPG, CAS 25265-71-8) en gotero de 20 ml: fijador de perfumería, solvente, cosolvente y humectante 100% inodoro para aumentar la fijación y duración de perfumes en El Salvador. Entregas a domicilio o retiro en local.`
    : isGalaxolide
    ? `Galaxolide 50% DEP (MP-99, CAS 1222-05-5) en gotero de 20 ml: fijador de perfumería almizclado (musk dulce floral) y potenciador de estela para perfumería fina en El Salvador. Norma IFRA sin alérgenos. Entregas a domicilio o retiro en local.`
    : isEtilenBrasilato
    ? `MP-0501 Etilen Brasilato 100% (Musk T, CAS 105-95-3) en gotero de 20 ml: fijador almizclado macrocíclico puro de larga duración para perfumes florales, amaderados, dulces y cálidos en El Salvador. Entregas a domicilio o retiro en local.`
    : isFestiveBox
    ? `Caja de Regalo Edición Fiestas (10 cm ancho × 14 cm alto × 5.5 cm profundidad) en cartulina blanca mate con ilustraciones en tinta violeta y recuadro frontal para sticker o dedicatoria. Caben todos los modelos de botes de 100 ml dentro ($0.60 c/u). Entregas a domicilio en El Salvador o retiro en C.C. El Rosal.`
    : isGiftBox
    ? `${displayName} para frasco de perfume de 100ml en El Salvador. Ideal para presentación, envíos y emprendedores de perfumería. Entregas a domicilio a todo El Salvador o retiro en local.`
    : `${displayName} - Insumos y fijadores para elaboración de perfumería fina en El Salvador. Entregas a domicilio a todo El Salvador o retiro en local.`;

  const keywords = isDipropilenglicol
    ? [
        'dipropilenglicol el salvador',
        'dipropilenglicol para perfumes',
        'fijador de perfumeria el salvador',
        'fijadores para perfumes el salvador',
        'dpg perfumeria',
        'solvente para perfumes el salvador',
        'cosolvente perfumeria fina',
        'mp-191 dipropilenglicol',
        'cas 25265-71-8',
        'insumos de perfumeria el salvador',
      ]
    : isGalaxolide
    ? [
        'galaxolide 50% dep el salvador',
        'galaxolide fijador de perfume',
        'fijador de perfumeria el salvador',
        'fijadores para perfumes el salvador',
        'fijador almizclado perfumeria',
        'almizcle para perfumes el salvador',
        'potenciador de estela perfume',
        'cas 1222-05-5',
        'mp-99 galaxolide',
        'insumos de perfumeria el salvador',
      ]
    : isEtilenBrasilato
    ? [
        'etilen brasilato el salvador',
        'etilen brasilato fijador de perfume',
        'ethylene brassylate el salvador',
        'musk t perfumeria',
        'fijador almizclado puro',
        'fijador de perfumeria el salvador',
        'cas 105-95-3',
        'mp-0501 etilen brasilato',
        'insumos de perfumeria el salvador',
      ]
    : isGiftBox
    ? [
        'caja de regalo para perfume el salvador',
        'cajas para perfumes 100ml el salvador',
        'caja edicion fiestas perfume',
        'empaques para perfumes el salvador',
        'cajas personalizadas para perfumeria',
        'cajas de presentacion para perfumes',
        'insumos de perfumeria el salvador',
      ]
    : undefined;

  const canonical = `https://aromaniaksv.com${getProductUrl(product)}`;
  const imageUrl = (isSticker || isFixativeOrSolvent || isGiftBox) && product.imageUrl
    ? `https://aromaniaksv.com${product.imageUrl}`
    : `https://aromaniaksv.com/images/meta/${encodeURIComponent(product.id)}.jpg?v=5`;

  return {
    title,
    description,
    ...(keywords ? { keywords } : {}),
    alternates: {
      canonical,
    },
    openGraph: {
      title: fullSocialTitle,
      description,
      url: canonical,
      siteName: 'Aromaniak SV',
      locale: 'es_SV',
      type: 'website',
      images: [
        {
          url: imageUrl,
          width: 1000,
          height: 1000,
          alt: `${displayName} - Aromaniak SV`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: fullSocialTitle,
      description,
      images: [imageUrl],
    },
    other: {
      'product:retailer_item_id': product.id,
      'product:brand': 'Aromaniak',
      'product:availability': product.stock > 0 ? 'in stock' : 'out of stock',
      'product:condition': 'new',
      'product:price:amount': product.price.toFixed(2),
      'product:price:currency': 'USD',
    },
  };
}

export default async function ProductLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const product = await getProductForSEO(id);

  const isSticker = product ? (product.category === 'Stickers' || String(product.id || '').startsWith('sticker-')) : false;
  const displayName = product ? (isSticker ? product.name : (product.officialName?.trim() || product.name)) : '';
  const isBottle = product && !isSticker ? (product.category?.toLowerCase().includes('bote') || product.name.toLowerCase().includes('bote')) : false;
  const isDipropilenglicol = product ? (product.id.includes('dipropilenglicol') || product.name.toLowerCase().includes('dipropilenglicol')) : false;
  const isGalaxolide = product ? (product.id.includes('galaxolide') || product.name.toLowerCase().includes('galaxolide')) : false;
  const isEtilenBrasilato = product ? (product.id.includes('etilen-brasilato') || product.name.toLowerCase().includes('etilen brasilato')) : false;
  const isGiftBox = product ? (product.id.includes('caja-') || product.name.toLowerCase().includes('caja')) : false;
  const isFestiveBox = product?.id === 'caja-regalo-edicion-fiestas';
  const isFixativeOrSolvent = isDipropilenglicol || isGalaxolide || isEtilenBrasilato;

  const jsonLd = product ? {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': product.id,
    productID: product.id,
    sku: product.id,
    mpn: product.sku || product.id,
    name: isDipropilenglicol
      ? `${displayName} - Fijador y Solvente de Perfumería`
      : isGalaxolide
      ? `${displayName} - Fijador de Perfumería Almizclado`
      : isEtilenBrasilato
      ? `${displayName} - Fijador Almizclado Puro 100%`
      : displayName,
    category: isFixativeOrSolvent ? 'Fijadores e Insumos de Perfumería' : product.category,
    description: isSticker
      ? (product.description || `${product.name} adhesivo para frasco de perfume en El Salvador.`)
      : isBottle
      ? `${displayName} con atomizador para elaboración y envasado de perfumes. Entregas a domicilio a todo El Salvador o retiro en local.`
      : isDipropilenglicol
      ? `MP-191 Dipropilenglicol (DPG, CAS 25265-71-8) en gotero de 20 ml: fijador de perfumería, solvente, cosolvente y humectante 100% inodoro para aumentar la fijación y duración de perfumes en El Salvador. Entregas a domicilio a todo El Salvador o retiro en local.`
      : isGalaxolide
      ? `Galaxolide 50% DEP (MP-99, CAS 1222-05-5) en gotero de 20 ml: fijador de perfumería almizclado (musk dulce floral) y potenciador de estela para perfumería fina en El Salvador. Entregas a domicilio a todo El Salvador o retiro en local.`
      : isEtilenBrasilato
      ? `MP-0501 Etilen Brasilato 100% (Musk T, CAS 105-95-3) en gotero de 20 ml: fijador almizclado macrocíclico puro de larga duración para perfumes florales, amaderados, dulces y cálidos en El Salvador. Entregas a domicilio a todo El Salvador o retiro en local.`
      : isFestiveBox
      ? `Caja de Regalo Edición Fiestas (10 cm ancho × 14 cm alto × 5.5 cm profundidad) en cartulina blanca mate con diseño fino en tinta violeta y recuadro frontal para etiqueta o dedicatoria. Caben todos nuestros modelos de botes de 100 ml dentro ($0.60 c/u). Entregas a domicilio a todo El Salvador o retiro en local.`
      : isGiftBox
      ? `${displayName} para frasco de perfume de 100ml en El Salvador. Entregas a domicilio a todo El Salvador o retiro en local.`
      : `Esencia concentrada ${displayName} para elaboración de perfumería fina en El Salvador. Entregas a domicilio a todo El Salvador o retiro en local.`,
    image: (isSticker || isFixativeOrSolvent || isGiftBox) && product.imageUrl
      ? `https://aromaniaksv.com${product.imageUrl}`
      : `https://aromaniaksv.com/images/meta/${encodeURIComponent(product.id)}.jpg?v=5`,
    brand: {
      '@type': 'Brand',
      name: 'Aromaniak',
    },
    offers: {
      '@type': 'Offer',
      sku: product.id,
      url: `https://aromaniaksv.com${getProductUrl(product)}`,
      priceCurrency: 'USD',
      price: product.price.toFixed(2),
      itemCondition: 'https://schema.org/NewCondition',
      availability: product.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      seller: {
        '@type': 'Organization',
        name: 'Aromaniak SV',
      },
      shippingDetails: {
        '@type': 'OfferShippingDetails',
        shippingRate: {
          '@type': 'MonetaryAmount',
          value: '2.90',
          currency: 'USD',
        },
        shippingDestination: {
          '@type': 'DefinedRegion',
          addressCountry: 'SV',
        },
        deliveryTime: {
          '@type': 'ShippingDeliveryTime',
          handlingTime: {
            '@type': 'QuantitativeValue',
            minValue: 0,
            maxValue: 1,
            unitCode: 'DAY',
          },
          transitTime: {
            '@type': 'QuantitativeValue',
            minValue: 1,
            maxValue: 2,
            unitCode: 'DAY',
          },
        },
      },
      hasMerchantReturnPolicy: {
        '@type': 'MerchantReturnPolicy',
        applicableCountry: 'SV',
        returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
        merchantReturnDays: 7,
        returnMethod: 'https://schema.org/ReturnInStore',
        returnFees: 'https://schema.org/FreeReturn',
      },
    },
  } : null;

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}
      {children}
    </>
  );
}

'use client';

import React, { useState, useMemo, useEffect, useLayoutEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { 
  Search, 
  Sparkles, 
  Truck, 
  ShieldCheck, 
  Droplets, 
  HeartHandshake, 
  ChevronRight,
  ArrowDown,
  Flame,
  X,
  AlertTriangle,
  CreditCard,
  ShieldAlert,
  Clock,
  MapPin,
  Wand2,
  CheckCircle2,
  PackageCheck,
  ArrowRight
} from 'lucide-react';
import { ProductItem, INITIAL_PRODUCTS, getStoredProducts, saveStoredProducts } from '@/lib/store';
import ProductCard from '@/components/ecommerce/ProductCard';
import PromoBannerCarousel from '@/components/ecommerce/PromoBannerCarousel';
import ReactiveSearchBar from '@/components/ecommerce/ReactiveSearchBar';
import { getInspiracionPerfumeName, isIncomingEssence } from '@/lib/perfumeNames';
import { useEcommerceCart } from '@/context/EcommerceCartContext';
import { isHalloweenPromoProduct, isHalloweenSeasonActive } from '@/lib/halloweenPromo';
import { isChristmasThemeActive } from '@/lib/christmasTheme';
import { WitchPotionsEventSection } from '@/app/pociones-halloween/page';

const PerfumeKitBuilderModal = dynamic(() => import('@/components/ecommerce/PerfumeKitBuilderModal'), { ssr: false });
const HomeBlogSection = dynamic(() => import('@/components/ecommerce/HomeBlogSection'));
const StoreLocationMapSection = dynamic(() => import('@/components/ecommerce/StoreLocationMapSection'));

export default function EcommerceHomePage() {
  const { setIsArmaTuPerfumeActive } = useEcommerceCart();
  const isChristmas = !isHalloweenSeasonActive() && isChristmasThemeActive();
  const activeTabClass = isChristmas ? 'xmas-tab-active' : 'clay-tab-active';
  const [products, setProducts] = useState<ProductItem[]>(INITIAL_PRODUCTS);

  // Sincronizar con almacenamiento local y con la API de productos una sola vez de forma eficiente
  useEffect(() => {
    let isMounted = true;

    // 1. Cargar catálogo local inicial para visualización inmediata sin parpadeo
    const localProds = getStoredProducts();
    if (localProds && localProds.length > 0) {
      setProducts(localProds);
    }

    // 2. Sincronizar con la API (consultando existencias frescas en tiempo real)
    fetch('/api/products?fresh=true', { cache: 'no-store' })
      .then(res => res.json())
      .then(data => {
        if (isMounted && data.success && Array.isArray(data.products) && data.products.length > 0) {
          setProducts(data.products);
          saveStoredProducts(data.products);
        }
      })
      .catch(err => console.error('Error sincronizando productos con Supabase en ecommerce:', err));

    // 3. Escuchar actualizaciones cuando otra pestaña o el POS modifique existencias
    const handleProductsUpdate = () => {
      if (isMounted) {
        const fresh = getStoredProducts();
        if (fresh && fresh.length > 0) {
          setProducts(fresh);
        }
      }
    };

    window.addEventListener('kodelocal_products_updated', handleProductsUpdate);
    window.addEventListener('storage', handleProductsUpdate);

    return () => {
      isMounted = false;
      window.removeEventListener('kodelocal_products_updated', handleProductsUpdate);
      window.removeEventListener('storage', handleProductsUpdate);
    };
  }, []);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGender, setSelectedGender] = useState<'Todos' | 'Caballero' | 'Dama' | 'Unisex'>('Todos');
  const [selectedCategory, setSelectedCategory] = useState<string>('Esencias para Perfume');
  const [selectedInsumoSubTab, setSelectedInsumoSubTab] = useState<'Insumos' | 'Stickers'>('Insumos');
  const [selectedStockFilter, setSelectedStockFilter] = useState<'Todos' | 'Disponibles' | 'Agotados'>('Todos');
  const [onlyHalloweenPromo, setOnlyHalloweenPromo] = useState<boolean>(false);
  const [onlyNewArrivals, setOnlyNewArrivals] = useState<boolean>(false);
  const [currentPage, setCurrentPage] = useState(1);
  // Columnas dinámicas según el tamaño de pantalla para calcular exactamente 7 filas
  const [columns, setColumns] = useState(2);
  const [initialEssenceId, setInitialEssenceId] = useState<string | null>(null);
  const [isCatalogHydrated, setIsCatalogHydrated] = useState(false);
  const lastValidScrollYRef = useRef<number>(0);
  const pendingScrollRestoreRef = useRef<{ scrollY: number; productId?: string } | null>(null);
  const prevQueryRef = useRef(searchQuery);

  // Restaurar estado del catálogo (página, filtros, columnas y posición de scroll) antes del primer pintado al retroceder
  useLayoutEffect(() => {
    if (typeof window === 'undefined') return;

    const nextCols = window.innerWidth >= 1280 ? 4 : window.innerWidth >= 768 ? 3 : 2;
    setColumns(nextCols);

    const localProds = getStoredProducts();
    if (localProds && localProds.length > 0) {
      setProducts(localProds);
    }

    const params = new URLSearchParams(window.location.search);
    const catParam = params.get('categoria') || params.get('category');
    const essenceParam = params.get('essenceId') || params.get('esenciaId');

    if (catParam === 'Arma tu perfume' || params.get('arma') === 'true' || essenceParam) {
      setSelectedCategory('Arma tu perfume');
      if (essenceParam) {
        setInitialEssenceId(essenceParam);
      }
      setTimeout(() => {
        const el = document.getElementById('seccion-arma-tu-perfume');
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        }
      }, 200);
    } else if (catParam === 'Stickers' || params.get('sub') === 'Stickers') {
      setSelectedCategory('Insumos');
      setSelectedInsumoSubTab('Stickers');
    } else {
      try {
        const rawState = sessionStorage.getItem('kodelocal_ecommerce_catalog_state_v1');
        let fallbackScrollY = 0;
        if (rawState) {
          const parsed = JSON.parse(rawState);
          if (parsed.selectedCategory && parsed.selectedCategory !== 'Pociones de la Bruja') {
            setSelectedCategory(parsed.selectedCategory);
          }
          if (parsed.selectedInsumoSubTab === 'Insumos' || parsed.selectedInsumoSubTab === 'Stickers') {
            setSelectedInsumoSubTab(parsed.selectedInsumoSubTab);
          }
          if (parsed.selectedGender) setSelectedGender(parsed.selectedGender);
          if (parsed.selectedStockFilter) setSelectedStockFilter(parsed.selectedStockFilter);
          if (typeof parsed.onlyHalloweenPromo === 'boolean') setOnlyHalloweenPromo(parsed.onlyHalloweenPromo);
          if (typeof parsed.searchQuery === 'string') {
            prevQueryRef.current = parsed.searchQuery;
            setSearchQuery(parsed.searchQuery);
          }
          if (typeof parsed.currentPage === 'number' && parsed.currentPage >= 1) {
            setCurrentPage(parsed.currentPage);
          }
          if (typeof parsed.scrollY === 'number' && parsed.scrollY > 0) {
            fallbackScrollY = parsed.scrollY;
            lastValidScrollYRef.current = parsed.scrollY;
          }
        }

        const rawReturn = sessionStorage.getItem('kodelocal_ecommerce_return_scroll_v1');
        if (rawReturn) {
          const parsedReturn = JSON.parse(rawReturn);
          sessionStorage.removeItem('kodelocal_ecommerce_return_scroll_v1');
          const targetY = typeof parsedReturn.scrollY === 'number' ? parsedReturn.scrollY : fallbackScrollY;
          pendingScrollRestoreRef.current = {
            scrollY: targetY,
            productId: parsedReturn.productId,
          };
          lastValidScrollYRef.current = targetY;
        } else if (fallbackScrollY > 0) {
          pendingScrollRestoreRef.current = {
            scrollY: fallbackScrollY,
          };
        }
      } catch {}
    }

    setIsCatalogHydrated(true);
  }, []);

  // Aplicar posición exacta de scroll inmediatamente después de hidratar la página restaurada (ej. página 6)
  useLayoutEffect(() => {
    if (!isCatalogHydrated || !pendingScrollRestoreRef.current || typeof window === 'undefined') return;
    const { scrollY, productId } = pendingScrollRestoreRef.current;
    pendingScrollRestoreRef.current = null;

    const applyScroll = () => {
      if (scrollY > 0) {
        window.scrollTo({ top: scrollY, behavior: 'instant' as ScrollBehavior });
      } else if (productId) {
        const cardEl = document.getElementById(`product-card-${productId}`);
        if (cardEl) {
          cardEl.scrollIntoView({ block: 'center', behavior: 'instant' as ScrollBehavior });
        }
      }
    };

    applyScroll();
    const rafId = window.requestAnimationFrame(applyScroll);
    const t1 = window.setTimeout(applyScroll, 50);
    const t2 = window.setTimeout(applyScroll, 150);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [isCatalogHydrated]);

  // Persistir página actual, filtros y scroll en sessionStorage para navegación hacia atrás del navegador
  useEffect(() => {
    if (!isCatalogHydrated || typeof window === 'undefined') return;
    try {
      sessionStorage.setItem(
        'kodelocal_ecommerce_catalog_state_v1',
        JSON.stringify({
          currentPage,
          selectedCategory,
          selectedInsumoSubTab,
          selectedGender,
          selectedStockFilter,
          onlyHalloweenPromo,
          searchQuery,
          scrollY: lastValidScrollYRef.current,
        })
      );
    } catch {}
  }, [isCatalogHydrated, currentPage, selectedCategory, selectedInsumoSubTab, selectedGender, selectedStockFilter, onlyHalloweenPromo, searchQuery]);

  useEffect(() => {
    if (!isCatalogHydrated || typeof window === 'undefined') return;
    const handleScrollSave = () => {
      if (window.location.pathname !== '/') return;
      if (sessionStorage.getItem('kodelocal_ecommerce_return_scroll_v1')) return;
      lastValidScrollYRef.current = window.scrollY;
      try {
        sessionStorage.setItem(
          'kodelocal_ecommerce_catalog_state_v1',
          JSON.stringify({
            currentPage,
            selectedCategory,
            selectedInsumoSubTab,
            selectedGender,
            selectedStockFilter,
            onlyHalloweenPromo,
            searchQuery,
            scrollY: window.scrollY,
          })
        );
      } catch {}
    };

    window.addEventListener('scroll', handleScrollSave, { passive: true });
    return () => window.removeEventListener('scroll', handleScrollSave);
  }, [isCatalogHydrated, currentPage, selectedCategory, selectedInsumoSubTab, selectedGender, selectedStockFilter, onlyHalloweenPromo, searchQuery]);

  // Sincronizar la barra de anuncios para ocultarla en "Arma tu propio perfume" y mostrarla al regresar
  useEffect(() => {
    setIsArmaTuPerfumeActive(selectedCategory === 'Arma tu perfume');
    return () => {
      setIsArmaTuPerfumeActive(false);
    };
  }, [selectedCategory, setIsArmaTuPerfumeActive]);

  // Manejar clic en el logo para regresar limpiamente al inicio
  useEffect(() => {
    const handleResetHome = () => {
      setSelectedCategory('Esencias para Perfume');
      setSearchQuery('');
      setSelectedGender('Todos');
      setSelectedStockFilter('Todos');
      setOnlyHalloweenPromo(false);
      setCurrentPage(1);
      setInitialEssenceId(null);
      lastValidScrollYRef.current = 0;
      if (typeof window !== 'undefined') {
        try {
          sessionStorage.removeItem('kodelocal_ecommerce_catalog_state_v1');
          sessionStorage.removeItem('kodelocal_ecommerce_return_scroll_v1');
        } catch {}
        if (window.location.hash || window.location.search) {
          window.history.replaceState(null, '', '/');
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };

    window.addEventListener('reset-home-page', handleResetHome);
    return () => {
      window.removeEventListener('reset-home-page', handleResetHome);
    };
  }, []);

  const isEcommerceEligible = (p: ProductItem) => {
    if (p.isAvailableOnline === false) return false;
    if (p.category === 'Logística' || p.id === 'ENVIO-DOM' || p.id === 'cmvfrqz7v0003jp08y8bmrnpz') return false;
    if (String(p.name || '').trim().toLowerCase() === '$1 alcohol') return false;
    return true;
  };

  const availableEssences = useMemo(() => {
    return products.filter((p) => p.category === 'Esencias para Perfume' && isEcommerceEligible(p));
  }, [products]);

  const availableBottles = useMemo(() => {
    return products.filter((p) => p.category === 'Botes' && isEcommerceEligible(p));
  }, [products]);

  useEffect(() => {
    const updateColumns = () => {
      const nextCols = window.innerWidth >= 1280 ? 4 : window.innerWidth >= 768 ? 3 : 2;
      setColumns(prev => (prev !== nextCols ? nextCols : prev));
    };

    updateColumns();
    window.addEventListener('resize', updateColumns);
    return () => window.removeEventListener('resize', updateColumns);
  }, []);

  // Filtrado reactivo de productos (con prioridad para Esencias antes de Stickers al buscar)
  const filteredProducts = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const list = products.filter((p) => {
      if (!isEcommerceEligible(p)) return false;
      const isDecant10ml =
        p.id === 'decant-10ml-tapa-negra' ||
        p.id === 'decant-10ml-tapa-plateada' ||
        p.name.toLowerCase().includes('decant 10ml');
      // Filtro de categoría
      let matchesCategory = true;
      if (q.length > 0) {
        // Al buscar en el buscador, si el usuario está en Esencias o Insumos, mostrar primero los perfumes/insumos y después los stickers correspondientes
        if (selectedCategory === 'Esencias para Perfume') {
          matchesCategory = p.category === 'Esencias para Perfume' || p.category === 'Stickers';
        } else if (selectedCategory === 'Insumos' || selectedCategory === 'Alcohol y Materiales') {
          if (selectedInsumoSubTab === 'Stickers') {
            matchesCategory = p.category === 'Stickers';
          } else {
            matchesCategory =
              p.category === 'Insumos y Materia Prima' ||
              p.category === 'Empaque' ||
              p.category === 'Insumos' ||
              p.category === 'Stickers';
          }
        } else if (selectedCategory === 'Botes') {
          matchesCategory = p.category === 'Botes' || isDecant10ml;
        } else if (selectedCategory === 'Arma tu perfume') {
          matchesCategory = p.category === 'Botes' || p.category === 'Esencias para Perfume';
        } else if (selectedCategory !== 'Todos') {
          matchesCategory = p.category === selectedCategory;
        }
      } else {
        if (selectedCategory === 'Insumos' || selectedCategory === 'Alcohol y Materiales') {
          if (selectedInsumoSubTab === 'Stickers') {
            matchesCategory = p.category === 'Stickers';
          } else {
            matchesCategory =
              p.category === 'Insumos y Materia Prima' ||
              p.category === 'Empaque' ||
              p.category === 'Insumos';
          }
        } else if (selectedCategory === 'Botes') {
          matchesCategory = p.category === 'Botes' || isDecant10ml;
        } else if (selectedCategory === 'Stickers') {
          matchesCategory = p.category === 'Stickers';
        } else if (selectedCategory === 'Arma tu perfume') {
          matchesCategory = p.category === 'Botes' || p.category === 'Esencias para Perfume';
        } else if (selectedCategory !== 'Todos') {
          matchesCategory = p.category === selectedCategory;
        }
      }

      // Filtro de Promo Halloween
      if (onlyHalloweenPromo && selectedCategory === 'Esencias para Perfume') {
        if (!isHalloweenPromoProduct(p)) return false;
      }

      // Filtro de Nuevos Ingresos (todas las esencias marcadas como Nuevo Ingreso: SKUs 62–111)
      if (onlyNewArrivals && selectedCategory === 'Esencias para Perfume') {
        if (!isIncomingEssence(p)) return false;
      }

      // Filtro de género (solo si es categoría de esencias)
      let matchesGender = true;
      if (selectedCategory === 'Esencias para Perfume' && selectedGender !== 'Todos') {
        matchesGender = p.gender ? p.gender.toLowerCase().includes(selectedGender.toLowerCase()) : false;
      }

      // Filtro de disponibilidad / existencias (para esencias se considera disponible si tiene 1 oz o ½ oz)
      const hasAnyStock =
        p.stock > 0 || (p.category === 'Esencias para Perfume' && (p.stockHalf || 0) > 0);
      let matchesStock = true;
      if (selectedStockFilter === 'Disponibles') {
        matchesStock = hasAnyStock;
      } else if (selectedStockFilter === 'Agotados') {
        matchesStock = !hasAnyStock;
      }

      // Filtro de búsqueda seguro
      const skuStr = String(p.sku || '').toLowerCase();
      const nameStr = String(p.name || '').toLowerCase();
      const brandStr = String(p.brand || '').toLowerCase();
      const barcodeStr = String(p.barcode || '');
      const officialStr = (p.officialName || '').toLowerCase();
      const descStr = String(p.description || '').toLowerCase();
      const inspiracionPerfumeStr = getInspiracionPerfumeName(p).toLowerCase();
      const normDesc = descStr.replace(/acqua/g, 'aqua');
      const normInspiracion = inspiracionPerfumeStr.replace(/acqua/g, 'aqua');

      // Normalización inteligente (ej. acqua / aqua)
      const normQ = q.replace(/acqua/g, 'aqua');
      const normName = nameStr.replace(/acqua/g, 'aqua');

      const matchesSearch = 
        !q ||
        skuStr === q ||
        nameStr.includes(q) ||
        normName.includes(normQ) ||
        officialStr.includes(q) ||
        brandStr.includes(q) ||
        barcodeStr.includes(q) ||
        descStr.includes(q) ||
        normDesc.includes(normQ) ||
        inspiracionPerfumeStr.includes(q) ||
        normInspiracion.includes(normQ);

      return matchesCategory && matchesGender && matchesStock && matchesSearch;
    });

    if (q.length > 0) {
      const getCategorySearchRank = (cat?: string) => {
        if (cat === 'Esencias para Perfume') return 0;
        if (cat === 'Stickers') return 2;
        return 1;
      };
      list.sort((a, b) => {
        const rankDiff = getCategorySearchRank(a.category) - getCategorySearchRank(b.category);
        if (rankDiff !== 0) return rankDiff;
        return 0;
      });
    }

    if (onlyNewArrivals && selectedCategory === 'Esencias para Perfume') {
      list.sort((a, b) => Number(b.sku || 0) - Number(a.sku || 0));
    }

    return list;
  }, [products, searchQuery, selectedGender, selectedCategory, selectedInsumoSubTab, selectedStockFilter, onlyHalloweenPromo, onlyNewArrivals]);

  // Paginación: Exactamente 7 filas por página según el número de columnas del dispositivo
  const targetRows = 7;
  const pageSize = targetRows * columns;

  const totalPages = useMemo(() => {
    if (filteredProducts.length === 0) return 1;
    return Math.ceil(filteredProducts.length / pageSize);
  }, [filteredProducts.length, pageSize]);

  // Si se filtran productos y la página actual excede el nuevo total, reajustar a la última válida
  useEffect(() => {
    if (!isCatalogHydrated) return;
    if (currentPage > totalPages) {
      setCurrentPage(Math.max(1, totalPages));
    }
  }, [totalPages, currentPage, isCatalogHydrated]);

  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredProducts.slice(start, start + pageSize);
  }, [filteredProducts, currentPage, pageSize]);

  // Generador de paginación inteligente: Siempre muestra la página 1, la última página y las páginas vecinas
  const paginationItems = useMemo(() => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }

    const items: (number | string)[] = [];

    // Siempre página 1
    items.push(1);

    let start = Math.max(2, currentPage - 1);
    let end = Math.min(totalPages - 1, currentPage + 1);

    if (currentPage <= 3) {
      start = 2;
      end = 4;
    } else if (currentPage >= totalPages - 2) {
      start = totalPages - 3;
      end = totalPages - 1;
    }

    if (start > 2) {
      items.push('ellipsis-start');
    }

    for (let p = start; p <= end; p++) {
      items.push(p);
    }

    if (end < totalPages - 1) {
      items.push('ellipsis-end');
    }

    // Siempre última página
    items.push(totalPages);

    return items;
  }, [totalPages, currentPage]);

  const handlePageChange = (newPage: number) => {
    setCurrentPage(newPage);
    const catalogEl = document.getElementById('catalogo');
    if (catalogEl) {
      const offset = 75;
      const bodyRect = document.body.getBoundingClientRect().top;
      const elementRect = catalogEl.getBoundingClientRect().top;
      const elementPosition = elementRect - bodyRect;
      const offsetPosition = elementPosition - offset;

      window.scrollTo({
        top: Math.max(0, offsetPosition),
        behavior: 'smooth'
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const isSearching = searchQuery.trim().length > 0;

  // Al buscar en modo sticky, llevar al usuario a ver los resultados desde la primera línea
  useEffect(() => {
    const trimmed = searchQuery.trim();
    const prevTrimmed = prevQueryRef.current.trim();
    if (trimmed.length > 0 && trimmed !== prevTrimmed) {
      const catalogEl = document.getElementById('catalogo');
      if (catalogEl && window.scrollY > 100) {
        const offset = 70;
        const bodyRect = document.body.getBoundingClientRect().top;
        const elementRect = catalogEl.getBoundingClientRect().top;
        const elementPosition = elementRect - bodyRect;
        const offsetPosition = elementPosition - offset;

        window.scrollTo({
          top: Math.max(0, offsetPosition),
          behavior: 'smooth'
        });
      }
    }
    prevQueryRef.current = searchQuery;
  }, [searchQuery]);

  const renderPagination = (position: 'top' | 'bottom') => {
    if (totalPages <= 1) return null;
    if (position === 'top' && currentPage === 1) return null;

    return (
      <div
        className={`flex flex-col sm:flex-row items-center justify-between gap-6 ${
          position === 'top'
            ? 'pb-6 pt-2 mb-6 border-b border-slate-200/80'
            : 'mt-8 pt-8 pb-14 border-t-2 border-slate-200/80'
        }`}
      >
        <span className="text-xs text-slate-500 font-semibold">
          Página <strong>{currentPage}</strong> de <strong>{totalPages}</strong> ({filteredProducts.length} productos en total)
        </span>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => handlePageChange(Math.max(1, currentPage - 1))}
            disabled={currentPage === 1}
            className="px-3 py-1.5 rounded-xl text-xs font-bold bg-white border border-slate-200 text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 transition-colors shadow-2xs cursor-pointer"
          >
            Anterior
          </button>

          {/* Páginas numéricas con página 1 y última siempre fijas para saltar fácilmente */}
          {paginationItems.map((item, idx) => {
            if (typeof item === 'string') {
              return (
                <span key={`ellipsis-${position}-${idx}`} className="w-5 text-center text-xs font-bold text-slate-400 select-none">
                  ...
                </span>
              );
            }

            return (
              <button
                key={`${position}-${item}`}
                onClick={() => handlePageChange(item)}
                className={`w-8 h-8 rounded-xl text-xs font-black transition-all cursor-pointer ${
                  currentPage === item
                    ? isChristmas
                      ? 'bg-gradient-to-r from-[#113d2e] via-[#17523e] to-[#113d2e] border border-[#d4af37]/55 text-white shadow-xs scale-105'
                      : 'clay-btn-primary text-white shadow-xs scale-105'
                    : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 shadow-2xs'
                }`}
              >
                {item}
              </button>
            );
          })}

          <button
            onClick={() => handlePageChange(Math.min(totalPages, currentPage + 1))}
            disabled={currentPage === totalPages}
            className="px-3 py-1.5 rounded-xl text-xs font-bold bg-white border border-slate-200 text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 transition-colors shadow-2xs cursor-pointer"
          >
            Siguiente
          </button>
        </div>
      </div>
    );
  };

  const handleSelectCategory = (cat: string, preselectedEssenceId?: string | null) => {
    setSelectedCategory(cat);
    setInitialEssenceId(preselectedEssenceId ?? null);
    setOnlyNewArrivals(false);
    if (cat === 'Botes' || cat === 'Insumos' || cat === 'Arma tu perfume') {
      setSelectedGender('Todos');
      setSelectedStockFilter('Todos');
    }
    setCurrentPage(1);

    // Centrar y alinear suavemente según el contenido de la página
    setTimeout(() => {
      if (cat === 'Arma tu perfume') {
        const el = document.getElementById('seccion-arma-tu-perfume');
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
          return;
        }
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 40);
  };

  const handleBuildPerfumeFromCard = React.useCallback((essenceProduct: ProductItem) => {
    handleSelectCategory('Arma tu perfume', essenceProduct.id);
  }, []);

  return (
    <div className="space-y-4 sm:space-y-6 pb-16">
      
      {/* ================= ENCABEZADO H1 SEMÁNTICO (SEO EL SALVADOR) ================= */}
      <h1 className="sr-only">
        Aromaniak SV | Esencias y Fragancias de Perfumería Fina en El Salvador
      </h1>

      {/* ================= BARRA DE BÚSQUEDA REACTIVA PERMANENTEMENTE STICKY (SE OCULTA EN ARMA TU PERFUME) ================= */}
      {selectedCategory !== 'Arma tu perfume' && (
        <ReactiveSearchBar
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          selectedCategory={selectedCategory}
          setSelectedCategory={setSelectedCategory}
          selectedGender={selectedGender}
          setSelectedGender={setSelectedGender}
          selectedStockFilter={selectedStockFilter}
          setSelectedStockFilter={setSelectedStockFilter}
          totalProducts={products.length}
          inStockCount={products.filter(p => p.stock > 0).length}
          outOfStockCount={products.filter(p => p.stock <= 0).length}
          setCurrentPage={setCurrentPage}
        />
      )}

      {/* ================= CARRUSEL PROMOCIONAL Y BANNER DEL KIT (SE OCULTA ÚNICA Y EXCLUSIVAMENTE EN ARMA TU PERFUME O AL BUSCAR) ================= */}
      {!isSearching && selectedCategory !== 'Arma tu perfume' && (
        <section className="pt-0 animate-in fade-in duration-300 space-y-3 sm:space-y-3.5">
          <PromoBannerCarousel 
            onExploreCatalog={() => {
              handleSelectCategory('Esencias para Perfume');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onFilterCategory={(cat) => {
              handleSelectCategory(cat);
              if (cat !== 'Arma tu perfume') {
                const el = document.getElementById('catalogo');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }
            }}
            onFilterNewArrivals={() => {
              setSelectedCategory('Esencias para Perfume');
              setSelectedGender('Todos');
              setSelectedStockFilter('Todos');
              setOnlyHalloweenPromo(false);
              setOnlyNewArrivals(true);
              setCurrentPage(1);
              setTimeout(() => {
                const el = document.getElementById('catalogo');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }, 40);
            }}
          />
        </section>
      )}

      {/* ================= CATÁLOGO DE PRODUCTOS ================= */}
      <section id="catalogo" className="space-y-4 scroll-mt-20">
        
        {/* Selector de Sección Claymorfista Responsivo con Pestañas: Esencias, Botes, Insumos y Arma tu perfume */}
        <div className="w-full">
          <div className="clay-tabs-track max-w-2xl mx-auto flex items-stretch gap-1">
            
            {/* Pestaña: Esencias */}
            <button
              type="button"
              onClick={() => handleSelectCategory('Esencias para Perfume')}
              className={`clay-tab-item py-2 sm:py-2.5 px-2.5 sm:px-4 text-xs sm:text-sm tracking-tight cursor-pointer transition-all duration-300 ${
                selectedCategory === 'Esencias para Perfume'
                  ? `${activeTabClass} flex-[1.3] sm:flex-[1.4]`
                  : 'clay-tab-inactive flex-1'
              }`}
            >
              <span>Esencias</span>
            </button>

            {/* Pestaña: Botes */}
            <button
              type="button"
              onClick={() => handleSelectCategory('Botes')}
              className={`clay-tab-item py-2 sm:py-2.5 px-2.5 sm:px-4 text-xs sm:text-sm tracking-tight cursor-pointer transition-all duration-300 ${
                selectedCategory === 'Botes'
                  ? `${activeTabClass} flex-[1.1] sm:flex-[1.2]`
                  : 'clay-tab-inactive flex-1'
              }`}
            >
              <span>Botes</span>
            </button>

            {/* Pestaña: Insumos (antes Alcohol y Materiales) */}
            <button
              type="button"
              onClick={() => handleSelectCategory('Insumos')}
              className={`clay-tab-item py-2 sm:py-2.5 px-2.5 sm:px-4 text-xs sm:text-sm tracking-tight cursor-pointer transition-all duration-300 ${
                selectedCategory === 'Insumos' || selectedCategory === 'Alcohol y Materiales'
                  ? `${activeTabClass} flex-[1.1] sm:flex-[1.2]`
                  : 'clay-tab-inactive flex-1'
              }`}
            >
              <span className="truncate">Insumos</span>
            </button>

            {/* Pestaña: Arma tu perfume */}
            <button
              type="button"
              onClick={() => handleSelectCategory('Arma tu perfume')}
              className={`clay-tab-item py-2 sm:py-2.5 px-2.5 sm:px-4 text-xs sm:text-sm tracking-tight cursor-pointer transition-all duration-300 ${
                selectedCategory === 'Arma tu perfume'
                  ? `${activeTabClass} flex-[1.3] sm:flex-[1.4]`
                  : 'clay-tab-inactive flex-1 text-amber-700 hover:text-amber-800'
              }`}
            >
              <span className="truncate flex items-center justify-center gap-1">
                <Wand2 className={`w-3.5 h-3.5 shrink-0 ${selectedCategory === 'Arma tu perfume' ? (isChristmas ? 'text-[#f3dfb0]' : 'text-white') : 'text-amber-500'}`} />
                <span>Arma tu perfume</span>
              </span>
            </button>

            {selectedCategory === 'Pociones de la Bruja' && (
              <button
                type="button"
                onClick={() => handleSelectCategory('Pociones de la Bruja')}
                className={`clay-tab-item ${activeTabClass} flex-[1.3] sm:flex-[1.4] py-2 sm:py-2.5 px-2.5 sm:px-4 text-xs sm:text-sm tracking-tight cursor-pointer transition-all duration-300`}
              >
                <span className="truncate">La Bruja</span>
              </button>
            )}

          </div>
        </div>

        {/* ================= VISTA CONDICIONAL: ARMA TU PERFUME, SECCIÓN DE LA BRUJA O CATÁLOGO ================= */}
        {selectedCategory === 'Arma tu perfume' ? (
          <section id="seccion-arma-tu-perfume" className="w-full flex justify-center scroll-mt-24 space-y-4 pt-1">
            <PerfumeKitBuilderModal
              inline={true}
              isOpen={true}
              onClose={() => handleSelectCategory('Esencias para Perfume')}
              availableEssences={availableEssences}
              availableBottles={availableBottles}
              initialEssenceId={initialEssenceId || undefined}
            />
          </section>
        ) : selectedCategory === 'Pociones de la Bruja' ? (
          <WitchPotionsEventSection
            inline={true}
            externalProducts={products}
            onBackToCatalog={() => handleSelectCategory('Esencias para Perfume')}
          />
        ) : (
          <>
            {/* Encabezado informativo del catálogo */}
            <div className="flex items-center justify-between gap-2 px-1 pt-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-xl font-black text-slate-900 tracking-tight flex items-center gap-1.5">
                  <span>
                    {selectedCategory === 'Esencias para Perfume' 
                      ? (selectedGender === 'Todos'
                          ? 'Esencias de Perfume'
                          : `Esencias • ${selectedGender === 'Caballero' ? 'Hombre' : selectedGender}`) 
                      : selectedCategory === 'Botes' 
                        ? 'Botes y Frascos' 
                        : selectedCategory === 'Insumos' || selectedCategory === 'Alcohol y Materiales'
                          ? (selectedInsumoSubTab === 'Stickers' ? 'Stickers para Perfumes • 5.3 × 5.0 cm ($0.35 c/u)' : 'Insumos y Materiales')
                          : selectedCategory}
                  </span>
                </h2>
                <span className={`clay-badge text-[10px] sm:text-xs border px-2.5 py-0.5 rounded-lg font-black ${
                  isChristmas
                    ? 'bg-[#f8fbf9] text-[#113d2e] border-[#d4af37]/40'
                    : 'bg-purple-50 text-purple-900 border-purple-200'
                }`}>
                  {filteredProducts.length} {selectedCategory === 'Esencias para Perfume' && !isSearching ? 'fragancias' : (selectedCategory === 'Insumos' && selectedInsumoSubTab === 'Stickers' && !isSearching) ? 'stickers' : 'productos'}
                </span>
                {onlyNewArrivals && selectedCategory === 'Esencias para Perfume' && (
                  <button
                    type="button"
                    onClick={() => {
                      setOnlyNewArrivals(false);
                      setCurrentPage(1);
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-gradient-to-r from-[#48266c] to-[#7c3aed] text-white text-[10px] sm:text-xs font-black shadow-xs hover:opacity-90 cursor-pointer"
                    title="Quitar filtro de Nuevos Ingresos"
                  >
                    <Sparkles className="w-3 h-3 text-amber-300" />
                    <span>Nuevos Ingresos</span>
                    <span className="ml-0.5 text-purple-200">× Ver todas</span>
                  </button>
                )}
              </div>
            </div>

            {/* ================= SUB-PESTAÑAS EN INSUMOS: INSUMOS / STICKERS ================= */}
            {(selectedCategory === 'Insumos' || selectedCategory === 'Alcohol y Materiales') && (
              <div className="w-full">
                <div className="clay-tabs-track max-w-md mx-auto flex items-stretch gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedInsumoSubTab('Insumos');
                      setCurrentPage(1);
                    }}
                    className={`clay-tab-item py-1.5 sm:py-2 px-3 sm:px-5 text-xs sm:text-sm tracking-tight cursor-pointer transition-all duration-300 ${
                      selectedInsumoSubTab === 'Insumos'
                        ? `${activeTabClass} flex-[1.2]`
                        : 'clay-tab-inactive flex-1'
                    }`}
                  >
                    <span>Insumos</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedInsumoSubTab('Stickers');
                      setCurrentPage(1);
                    }}
                    className={`clay-tab-item py-1.5 sm:py-2 px-3 sm:px-5 text-xs sm:text-sm tracking-tight cursor-pointer transition-all duration-300 ${
                      selectedInsumoSubTab === 'Stickers'
                        ? `${activeTabClass} flex-[1.2]`
                        : 'clay-tab-inactive flex-1'
                    }`}
                  >
                    <span>Stickers</span>
                  </button>
                </div>
              </div>
            )}

            {/* ================= FILTRO CLAYMÓRFICO: TODAS / HOMBRE / DAMA / UNISEX ================= */}
            {selectedCategory === 'Esencias para Perfume' && (
              <div className="w-full">
                <div className="clay-tabs-track max-w-2xl mx-auto">
                  {/* Pestaña: Todas / Más Vendidas */}
                  <button
                    type="button"
                    onClick={() => {
                      setOnlyHalloweenPromo(false);
                      setSelectedGender('Todos');
                      setCurrentPage(1);
                    }}
                    className={`clay-tab-item py-1.5 sm:py-2 px-2 sm:px-3.5 text-xs sm:text-sm tracking-tight cursor-pointer transition-all duration-300 ${
                      selectedGender === 'Todos'
                        ? `${activeTabClass} flex-[1.3] sm:flex-[1.4]`
                        : 'clay-tab-inactive flex-1'
                    }`}
                  >
                    <span className="truncate">Todas</span>
                  </button>

                  {/* Pestaña: Hombre */}
                  <button
                    type="button"
                    onClick={() => {
                      setOnlyHalloweenPromo(false);
                      setSelectedGender('Caballero');
                      setCurrentPage(1);
                    }}
                    className={`clay-tab-item py-1.5 sm:py-2 px-2 sm:px-3.5 text-xs sm:text-sm tracking-tight cursor-pointer transition-all duration-300 ${
                      selectedGender === 'Caballero'
                        ? `${activeTabClass} flex-[1.3] sm:flex-[1.4]`
                        : 'clay-tab-inactive flex-1'
                    }`}
                  >
                    <span>Hombre</span>
                  </button>

                  {/* Pestaña: Dama */}
                  <button
                    type="button"
                    onClick={() => {
                      setOnlyHalloweenPromo(false);
                      setSelectedGender('Dama');
                      setCurrentPage(1);
                    }}
                    className={`clay-tab-item py-1.5 sm:py-2 px-2 sm:px-3.5 text-xs sm:text-sm tracking-tight cursor-pointer transition-all duration-300 ${
                      selectedGender === 'Dama'
                        ? `${activeTabClass} flex-[1.3] sm:flex-[1.4]`
                        : 'clay-tab-inactive flex-1'
                    }`}
                  >
                    <span>Dama</span>
                  </button>

                  {/* Pestaña: Unisex */}
                  <button
                    type="button"
                    onClick={() => {
                      setOnlyHalloweenPromo(false);
                      setSelectedGender('Unisex');
                      setCurrentPage(1);
                    }}
                    className={`clay-tab-item py-1.5 sm:py-2 px-2 sm:px-3.5 text-xs sm:text-sm tracking-tight cursor-pointer transition-all duration-300 ${
                      selectedGender === 'Unisex'
                        ? `${activeTabClass} flex-[1.3] sm:flex-[1.4]`
                        : 'clay-tab-inactive flex-1'
                    }`}
                  >
                    <span>Unisex</span>
                  </button>
                </div>
              </div>
            )}

            {/* ================= PAGINACIÓN SUPERIOR ================= */}
            {renderPagination('top')}

            {/* ================= REJILLA DE PRODUCTOS (EXACTAMENTE 7 FILAS POR PÁGINA) ================= */}
            {paginatedProducts.length === 0 ? (
              <div className="clay-card p-12 text-center space-y-3">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-indigo-50 text-indigo-400 flex items-center justify-center">
                  <Search className="w-6 h-6" />
                </div>
                <h3 className="font-black text-slate-800 text-base">No encontramos resultados para tu búsqueda</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Intenta buscar por el nombre del perfume o limpia los filtros de búsqueda.
                </p>
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedGender('Todos');
                    setSelectedCategory('Esencias para Perfume');
                  }}
                  className="clay-btn clay-btn-primary px-4 py-2 text-xs rounded-xl font-bold mt-2"
                >
                  Restablecer Filtros
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-x-3 sm:gap-x-4 md:gap-x-5 gap-y-10 sm:gap-y-12">
                {paginatedProducts.map((prod, idx) => (
                  <ProductCard
                    key={prod.id}
                    product={prod}
                    priority={currentPage === 1 && idx < 2}
                    onBuildPerfume={handleBuildPerfumeFromCard}
                  />
                ))}
              </div>
            )}

            {/* ================= PAGINACIÓN INFERIOR ================= */}
            {renderPagination('bottom')}

            {/* ================= TAMBIÉN TE PODRÍA INTERESAR (STICKERS EN LA SUB-PESTAÑA INSUMOS) ================= */}
            {(selectedCategory === 'Insumos' || selectedCategory === 'Alcohol y Materiales') &&
              selectedInsumoSubTab === 'Insumos' &&
              !isSearching && (
                <div className="pt-8 mt-4 border-t border-slate-200/80 space-y-4">
                  <div className="flex items-center justify-between gap-2 px-1">
                    <div>
                      <h3 className="text-base sm:text-xl font-black text-slate-900 tracking-tight">
                        También te podría interesar
                      </h3>
                      <p className="text-xs text-slate-500 font-medium">
                        Stickers adhesivos con notas olfativas y casa inspirada (5.3 × 5.0 cm • $0.35 c/u)
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedInsumoSubTab('Stickers');
                        setCurrentPage(1);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="text-xs sm:text-sm font-black text-purple-700 hover:text-purple-900 cursor-pointer shrink-0"
                    >
                      Ver todos los stickers →
                    </button>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-x-3 sm:gap-x-4 md:gap-x-5 gap-y-10 sm:gap-y-12">
                    {products
                      .filter((p) => p.category === 'Stickers' && isEcommerceEligible(p))
                      .slice(0, 8)
                      .map((stickerProd) => (
                        <ProductCard key={`insumo-suggest-${stickerProd.id}`} product={stickerProd} />
                      ))}
                  </div>
                </div>
              )}
          </>
        )}

      </section>

      {/* ================= SECCIÓN EDUCATIVA: CÓMO PEDIR ================= */}
      <section className="cv-auto clay-card p-5 sm:p-8 md:p-10 border border-white/90 bg-white/80 space-y-8 rounded-3xl shadow-sm">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-purple-100 text-purple-800 border border-purple-200/80 shadow-2xs">
            <Sparkles className="w-3 h-3 text-purple-600 shrink-0" />
            <span>Proceso de Compra Simple y Transparente</span>
          </div>
          <h3 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            ¿Cómo comprar en Aromaniak? En 4 pasos fáciles
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 font-medium leading-relaxed">
            Sin complicaciones ni intermediarios. Compra en línea en 2 minutos con <strong className="text-indigo-700">retiro gratis en sucursal</strong> o <strong className="text-indigo-700">envío express a los 14 departamentos de El Salvador</strong>.
          </p>
        </div>

        {/* 4 Pasos del Flujo con Diseño Interactivo e Intuitivo */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          
          {/* Paso 1 */}
          <div className="clay-card p-5 rounded-2xl bg-white/95 border border-slate-200/80 flex flex-col justify-between space-y-4 hover:shadow-md transition-all group">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-purple-600 text-white font-black text-sm flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
                  01
                </div>
                <span className="text-[10px] font-black uppercase tracking-wider text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100">
                  Selección
                </span>
              </div>
              <h4 className="font-extrabold text-sm sm:text-base text-slate-900 leading-snug">
                Elige tus Productos o Fragancia
              </h4>
              <ul className="space-y-2 text-[11px] sm:text-xs text-slate-600 font-medium leading-relaxed">
                <li className="flex items-start gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 shrink-0 mt-0.5" />
                  <span><strong>Esencias puras 100%:</strong> Presentación en 1 Onza o Media Onza (½ oz).</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 shrink-0 mt-0.5" />
                  <span><strong>Botes e insumos:</strong> Frascos de 100ml de vidrio pesado y atomizadores de micro-difusión.</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-purple-600 shrink-0 mt-0.5" />
                  <span><strong>¿Listo para usar?:</strong> Usa nuestro configurador <em>'Arma tu Perfume'</em>.</span>
                </li>
              </ul>
            </div>
            <div className="pt-2 border-t border-slate-100 text-[10px] text-slate-400 font-semibold">
              Stock físico en tiempo real
            </div>
          </div>

          {/* Paso 2 */}
          <div className="clay-card p-5 rounded-2xl bg-white/95 border border-slate-200/80 flex flex-col justify-between space-y-4 hover:shadow-md transition-all group">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-purple-600 to-pink-600 text-white font-black text-sm flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
                  02
                </div>
                <span className="text-[10px] font-black uppercase tracking-wider text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md border border-purple-100">
                  Entrega
                </span>
              </div>
              <h4 className="font-extrabold text-sm sm:text-base text-slate-900 leading-snug">
                Elige Retiro Gratis o Envío
              </h4>
              <ul className="space-y-2 text-[11px] sm:text-xs text-slate-600 font-medium leading-relaxed">
                <li className="flex items-start gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-purple-600 shrink-0 mt-0.5" />
                  <span><strong>Retiro en Local:</strong> Pasa por tu pedido a Centro Comercial El Rosal, Calle El Progreso, San Salvador sin pagar envío.</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <Truck className="w-3.5 h-3.5 text-purple-600 shrink-0 mt-0.5" />
                  <span><strong>Envío a Domicilio:</strong> Cobertura nacional a los 14 departamentos de El Salvador en 24 a 48 horas.</span>
                </li>
              </ul>
            </div>
            <div className="pt-2 border-t border-slate-100 text-[10px] text-slate-400 font-semibold">
              Retiro inmediato sin filas
            </div>
          </div>

          {/* Paso 3 */}
          <div className="clay-card p-5 rounded-2xl bg-white/95 border border-slate-200/80 flex flex-col justify-between space-y-4 hover:shadow-md transition-all group">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-600 text-white font-black text-sm flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
                  03
                </div>
                <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100">
                  Pago Seguro
                </span>
              </div>
              <h4 className="font-extrabold text-sm sm:text-base text-slate-900 leading-snug">
                Paga de Forma 100% Confiable
              </h4>
              <ul className="space-y-2 text-[11px] sm:text-xs text-slate-600 font-medium leading-relaxed">
                <li className="flex items-start gap-1.5">
                  <CreditCard className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  <span><strong>Tarjetas de Crédito y Débito:</strong> Procesadas al instante vía pasarela bancaria oficial Wompi (Visa / Mastercard).</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  <span><strong>Transferencia Bancaria:</strong> Cuentas oficiales en Banco Agrícola y BAC Credomatic.</span>
                </li>
              </ul>
            </div>
            <div className="pt-2 border-t border-slate-100 text-[10px] text-slate-400 font-semibold">
              Cifrado de grado bancario
            </div>
          </div>

          {/* Paso 4 */}
          <div className="clay-card p-5 rounded-2xl bg-white/95 border border-slate-200/80 flex flex-col justify-between space-y-4 hover:shadow-md transition-all group">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-600 to-orange-600 text-white font-black text-sm flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
                  04
                </div>
                <span className="text-[10px] font-black uppercase tracking-wider text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-100">
                  Despacho
                </span>
              </div>
              <h4 className="font-extrabold text-sm sm:text-base text-slate-900 leading-snug">
                Recibe o Pasa por tu Pedido
              </h4>
              <ul className="space-y-2 text-[11px] sm:text-xs text-slate-600 font-medium leading-relaxed">
                <li className="flex items-start gap-1.5">
                  <PackageCheck className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                  <span><strong>Confirmación instantánea:</strong> Comprobante automático y soporte directo por WhatsApp (+503 6043-7496).</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                  <span><strong>Rastreo transparente:</strong> Guía en línea si es a domicilio o entrega express en mostrador si es retiro.</span>
                </li>
              </ul>
            </div>
            <div className="pt-2 border-t border-slate-100 text-[10px] text-slate-400 font-semibold">
              Entrega rápida de 24 a 48 horas
            </div>
          </div>

        </div>

        {/* Barra de Garantías Aromaniak */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-center text-xs font-bold text-slate-700">
          <div className="bg-slate-50 border border-slate-200/70 p-3 rounded-2xl flex items-center justify-center gap-2">
            <Sparkles className="w-4 h-4 text-purple-600 shrink-0" />
            <span>Esencias 100% Puras</span>
          </div>
          <div className="bg-slate-50 border border-slate-200/70 p-3 rounded-2xl flex items-center justify-center gap-2">
            <MapPin className="w-4 h-4 text-rose-500 shrink-0" />
            <span>Retiro Gratis en Tienda</span>
          </div>
          <div className="bg-slate-50 border border-slate-200/70 p-3 rounded-2xl flex items-center justify-center gap-2">
            <Truck className="w-4 h-4 text-indigo-600 shrink-0" />
            <span>Envíos a 14 Departamentos</span>
          </div>
          <div className="bg-slate-50 border border-slate-200/70 p-3 rounded-2xl flex items-center justify-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Garantía de Satisfacción</span>
          </div>
        </div>

        {/* Banner Oficial de Advertencias de Seguridad Médica y Uso Responsable */}
        <div className="clay-card p-4 sm:p-5 bg-amber-50/90 border border-amber-300/80 text-amber-950 space-y-2 text-xs rounded-2xl">
          <div className="flex items-center gap-2 text-amber-900 font-black text-sm">
            <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
            <span>Aviso Importante de Salud y Seguridad: Uso Responsable</span>
          </div>
          <ul className="space-y-1.5 pl-5 list-disc text-[11px] sm:text-xs text-amber-900/90 font-medium leading-relaxed">
            <li>
              <strong>No usar directamente sobre la piel:</strong> Las esencias son concentrados puros y <strong>tienen que ser mezcladas sí o sí con alcohol especial de perfumería</strong> antes de cualquier aplicación. El máximo recomendado para 100ml es de una onza y una media onza, más de eso no es recomendado.
            </li>
            <li>
              <strong>Bajo ningún motivo deben ser ingeridas, inhaladas directamente ni tener contacto con los ojos.</strong> En caso de contacto accidental con los ojos, enjuagar con abundante agua y consultar a un médico.
            </li>
            <li>
              <strong>Uso restringido ante alergias:</strong> No deben ser usadas por personas con alergias o antecedentes/experiencias previas de alergia a los perfumes, al alcohol o a cualquiera de sus componentes químicos. Mantener fuera del alcance de niños y mascotas.
            </li>
          </ul>
        </div>
      </section>

      {/* ================= SUCURSAL FÍSICA Y MAPA INTERACTIVO (GOOGLE MAPS) ================= */}
      <StoreLocationMapSection />

      {/* ================= SECCIÓN DE ARTÍCULOS Y GUÍAS DEL BLOG EN LA PÁGINA PRINCIPAL ================= */}
      <HomeBlogSection />

      {/* ================= SECCIÓN DE AUTORIDAD Y PREGUNTAS FRECUENTES (SEO GOOGLE EL SALVADOR - VISIBLE PARA MOTORES DE BÚSQUEDA) ================= */}
      <section id="faq-perfumeria-el-salvador" className="sr-only" aria-label="Información y Preguntas Frecuentes">
        <div>
          <span>
            Distribuidora de Esencias Perfumería Fina en El Salvador
          </span>
          <h2>
            Aromaniak SV: Distribuidora de Esencias Perfumería Fina, Aromas Químicos y Botes de Vidrio
          </h2>
          <p>
            Distribuidora de esencias de perfumería fina, aromas químicos, aromas de esencias, botes de vidrio y materias primas en El Salvador. Entregas a domicilio a todo El Salvador o retiro en local.
          </p>
        </div>

        <div>
          <div>
            <h3>
              ¿Dónde comprar esencias de perfumería fina y materias primas en El Salvador?
            </h3>
            <p>
              En <strong>Aromaniak SV</strong> puedes adquirir en línea esencias concentradas 100% puras, aromas químicos, aromas de esencias, botes de vidrio y materias primas para elaboración de perfumería fina con entregas a domicilio a todo El Salvador o retiro en local.
            </p>
          </div>

          <div>
            <h3>
              ¿Tienen entregas a domicilio a todo El Salvador o retiro en local?
            </h3>
            <p>
              Sí, contamos con <strong>entregas a domicilio a todo El Salvador</strong> en un plazo de 24 a 48 horas hábiles, o puedes pasar retirando tu pedido directamente en nuestro local en San Salvador (Centro Comercial El Rosal, Calle El Progreso).
            </p>
          </div>

          <div>
            <h3>
              ¿Venden esencias por onza, media onza y botes de vidrio para elaborar perfumes?
            </h3>
            <p>
              Totalmente. Ofrecemos venta de esencias desde media onza (½ oz), onza completa (1 oz), frascos y botes de vidrio con atomizador de lujo (30ml, 50ml, 100ml), alcohol especial de perfumería y fijadores para que elabores tus fragancias.
            </p>
          </div>

          <div>
            <h3>
              ¿Qué calidad y fijación tienen las esencias de Aromaniak?
            </h3>
            <p>
              Nuestras esencias son grado cosmético premium sin diluir, ofreciendo una duración estimada de 4 a 8 horas en piel (según la familia olfativa) al mezclarse con nuestra fórmula balanceada de alcohol de perfumería.
            </p>
          </div>
        </div>

        {/* Directorio de enlaces crawlables para indexación inmediata de Googlebot desde la página principal */}
        <nav aria-label="Directorio e Índice de Páginas para Googlebot">
          <h4>Secciones y Catálogo Aromaniak</h4>
          <ul>
            <li><Link href="/">Catálogo Principal de Esencias y Fragancias</Link></li>
            <li><Link href="/esencias-y-fragancias-el-salvador">Esencias Puras y Fragancias en El Salvador</Link></li>
            <li><Link href="/mejor-proveedor-esencias-el-salvador">Mejor Proveedor de Esencias y Fragancias en El Salvador</Link></li>
            <li><Link href="/?categoria=Botes">Botes y Frascos de Vidrio 100ml con Atomizador</Link></li>
            <li><Link href="/?categoria=Arma+tu+perfume">Arma tu Propio Perfume en El Salvador</Link></li>
            <li><Link href="/?categoria=Insumos">Insumos y Materias Primas de Perfumería</Link></li>
            <li><Link href="/blog">Blog y Guías de Perfumería en El Salvador</Link></li>
            <li><Link href="/blog/por-que-aromaniak-es-la-mejor-opcion-para-emprender-en-el-salvador">Por Qué Aromaniak es la Mejor Opción para Emprender en El Salvador</Link></li>
            <li><Link href="/blog/como-armar-tu-propio-perfume-en-casa-con-esencias">Cómo armar tu propio perfume en casa con esencias Aromaniak</Link></li>
            <li><Link href="/blog/como-vender-perfumes-desde-casa-el-salvador-e3de2e19">Guía para principiantes: cómo empezar a vender perfumes desde casa en El Salvador</Link></li>
            <li><Link href="/terminos">Términos y Condiciones del Servicio</Link></li>
            <li><Link href="/politica-privacidad">Política de Privacidad y Tratamiento de Datos</Link></li>
            <li><a href="/sitemap.xml">Mapa del Sitio XML Oficial</a></li>
          </ul>
        </nav>

        {/* JSON-LD FAQPage para Google Rich Snippets */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "FAQPage",
              "mainEntity": [
                {
                  "@type": "Question",
                  "name": "¿Dónde comprar esencias de perfumería fina y materias primas en El Salvador?",
                  "acceptedAnswer": {
                    "@type": "Answer",
                    "text": "En Aromaniak SV puedes comprar en línea esencias concentradas 100% puras de perfumería fina, aromas químicos, botes de vidrio y materias primas para la elaboración de fragancias. Ofrecemos venta por onza y media onza con entregas a domicilio a todo El Salvador o retiro en local."
                  }
                },
                {
                  "@type": "Question",
                  "name": "¿Tienen entregas a domicilio a todo El Salvador o retiro en local?",
                  "acceptedAnswer": {
                    "@type": "Answer",
                    "text": "Sí, contamos con entregas a domicilio a todo El Salvador en un plazo de 24 a 48 horas hábiles, o puedes pasar retirando tu pedido directamente en nuestro local."
                  }
                },
                {
                  "@type": "Question",
                  "name": "¿Venden esencias por onza, media onza y botes de vidrio para elaborar perfumes?",
                  "acceptedAnswer": {
                    "@type": "Answer",
                    "text": "Sí, en Aromaniak vendemos esencias por onza y media onza, botes de vidrio con atomizador de lujo, alcohol especial de perfumería e insumos completos para la elaboración de fragancias en El Salvador."
                  }
                },
                {
                  "@type": "Question",
                  "name": "¿Qué calidad y fijación tienen las esencias de Aromaniak?",
                  "acceptedAnswer": {
                    "@type": "Answer",
                    "text": "Nuestras esencias son grado cosmético premium 100% puras sin diluir, con una duración estimada de 4 a 8 horas según la familia olfativa al formularse con alcohol de perfumería."
                  }
                }
              ]
            })
          }}
        />

        {/* JSON-LD Schema.org Store & WebSite exclusivo para la tienda e-commerce */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@graph": [
                {
                  "@type": "Store",
                  "@id": "https://aromaniaksv.com/#store",
                  "name": "Aromaniak SV - Distribuidora de Esencias Perfumería Fina",
                  "alternateName": ["Aromaniak El Salvador", "Aromaniak Distribuidora de Esencias"],
                  "url": "https://aromaniaksv.com",
                  "logo": "https://aromaniaksv.com/apple-touch-icon.png",
                  "image": "https://aromaniaksv.com/images/logo.png",
                  "description": "Distribuidora de esencias de perfumería fina, aromas químicos, aromas de esencias, botes de vidrio y materias primas en El Salvador. Entregas a domicilio a todo El Salvador o retiro en local.",
                  "telephone": "+50360437496",
                  "priceRange": "$",
                  "currenciesAccepted": "USD",
                  "paymentAccepted": "Cash, Credit Card, Debit Card, Wompi, Bank Transfer, Bitcoin",
                  "address": {
                    "@type": "PostalAddress",
                    "streetAddress": "Centro Comercial El Rosal, Calle El Progreso",
                    "addressLocality": "San Salvador",
                    "addressRegion": "San Salvador",
                    "addressCountry": "SV"
                  },
                  "geo": {
                    "@type": "GeoCoordinates",
                    "latitude": 13.6968,
                    "longitude": -89.2208
                  },
                  "hasMap": "https://maps.app.goo.gl/shtetXTGcPZQpBwY6",
                  "areaServed": [
                    { "@type": "AdministrativeArea", "name": "San Salvador" },
                    { "@type": "AdministrativeArea", "name": "La Libertad" },
                    { "@type": "AdministrativeArea", "name": "Santa Ana" },
                    { "@type": "AdministrativeArea", "name": "San Miguel" },
                    { "@type": "Country", "name": "El Salvador" }
                  ],
                  "openingHoursSpecification": [
                    {
                      "@type": "OpeningHoursSpecification",
                      "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
                      "opens": "09:00",
                      "closes": "18:00"
                    },
                    {
                      "@type": "OpeningHoursSpecification",
                      "dayOfWeek": ["Saturday"],
                      "opens": "09:00",
                      "closes": "13:00"
                    }
                  ],
                  "hasOfferCatalog": {
                    "@type": "OfferCatalog",
                    "name": "Catálogo de Esencias y Perfumería Fina en El Salvador",
                    "itemListElement": [
                      {
                        "@type": "OfferCatalog",
                        "name": "Esencias Concentradas de Perfumería Fina",
                        "description": "Esencias 100% puras para inspiraciones de alta fijación por onza y media onza en El Salvador"
                      },
                      {
                        "@type": "OfferCatalog",
                        "name": "Botes y Frascos de Vidrio con Atomizador",
                        "description": "Envases y frascos de vidrio para perfumería al por mayor y al detalle"
                      },
                      {
                        "@type": "OfferCatalog",
                        "name": "Materias Primas e Insumos Químicos de Perfumería",
                        "description": "Alcohol especial de perfumería y fijadores de aroma"
                      }
                    ]
                  }
                },
                {
                  "@type": "WebSite",
                  "@id": "https://aromaniaksv.com/#website",
                  "url": "https://aromaniaksv.com",
                  "name": "Aromaniak SV",
                  "description": "Distribuidora de esencias de perfumería fina, aromas químicos, botes de vidrio y materias primas en El Salvador",
                  "inLanguage": "es-SV",
                  "potentialAction": {
                    "@type": "SearchAction",
                    "target": "https://aromaniaksv.com/?q={search_term_string}",
                    "query-input": "required name=search_term_string"
                  }
                }
              ]
            })
          }}
        />
      </section>

    </div>
  );
}

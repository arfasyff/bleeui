import React, { useId } from 'react';
import {
  CakeSlice,
  Coffee,
  Cookie,
  Croissant,
  Crown,
  CupSoda,
  Flame,
  Flower2,
  Gem,
  Gift,
  Headphones,
  Heart,
  Home,
  IceCreamCone,
  Leaf,
  Package,
  Palette,
  Percent,
  Pizza,
  Sandwich,
  Shirt,
  ShoppingBag,
  Smartphone,
  Soup,
  Sparkles,
  Star,
  Tag,
  Utensils,
  Watch,
  Zap,
} from 'lucide-react';
import type { CategoryId, IllustrationType } from '../../types/menu';

export const CATEGORY_ICON_CHOICES: Array<{ key: string; label: string }> = [
  // General Store & Retail
  { key: 'shopping-bag', label: 'Shop / General' },
  { key: 'sparkles', label: 'New Arrivals' },
  { key: 'star', label: 'Bestsellers' },
  { key: 'flame', label: 'Trending' },
  { key: 'percent', label: 'Sale / Deals' },
  { key: 'tag', label: 'Collections' },
  // Fashion & Accessories
  { key: 'shirt', label: 'Apparel' },
  { key: 'gem', label: 'Jewelry' },
  { key: 'watch', label: 'Watches / Carry' },
  { key: 'crown', label: 'Premium / VIP' },
  // Beauty, Wellness & Gifts
  { key: 'leaf', label: 'Skincare / Natural' },
  { key: 'flower', label: 'Beauty / Floral' },
  { key: 'gift', label: 'Gifts & Hampers' },
  { key: 'heart', label: 'Favorites' },
  // Tech, Home & Lifestyle
  { key: 'smartphone', label: 'Gadgets / Tech' },
  { key: 'headphones', label: 'Audio' },
  { key: 'zap', label: 'Electronics' },
  { key: 'home', label: 'Home & Living' },
  { key: 'palette', label: 'Art & Craft' },
  { key: 'package', label: 'Bundles / Boxes' },
];

interface CategoryIconProps {
  id: CategoryId;
  active: boolean;
}

export const CategoryIcon: React.FC<CategoryIconProps> = ({ id, active }) => {
  const stroke = active ? 'var(--theme-primary)' : 'var(--theme-muted)';
  const fillAccent = active ? 'var(--theme-tint)' : 'transparent';
  const lucideClass = `w-5 h-5 ${active ? 'text-[var(--theme-primary)]' : 'text-[var(--theme-muted)]'}`;

  switch (id) {
    case 'coffee':
      return <Coffee className={lucideClass} strokeWidth={1.8} aria-hidden="true" />;
    case 'cup-soda':
      return <CupSoda className={lucideClass} strokeWidth={1.8} aria-hidden="true" />;
    case 'cake-slice':
      return <CakeSlice className={lucideClass} strokeWidth={1.8} aria-hidden="true" />;
    case 'croissant':
      return <Croissant className={lucideClass} strokeWidth={1.8} aria-hidden="true" />;
    case 'utensils':
      return <Utensils className={lucideClass} strokeWidth={1.8} aria-hidden="true" />;
    case 'soup':
      return <Soup className={lucideClass} strokeWidth={1.8} aria-hidden="true" />;
    case 'pizza':
      return <Pizza className={lucideClass} strokeWidth={1.8} aria-hidden="true" />;
    case 'sandwich':
      return <Sandwich className={lucideClass} strokeWidth={1.8} aria-hidden="true" />;
    case 'ice-cream':
      return <IceCreamCone className={lucideClass} strokeWidth={1.8} aria-hidden="true" />;
    case 'cookie':
      return <Cookie className={lucideClass} strokeWidth={1.8} aria-hidden="true" />;
    case 'bestsellers':
    case 'best-selling':
      return (
        <Flame
          className={lucideClass}
          strokeWidth={1.9}
          fill={active ? 'currentColor' : 'none'}
          aria-hidden="true"
        />
      );
    case 'flame':
      return <Flame className={lucideClass} strokeWidth={1.8} aria-hidden="true" />;
    case 'sparkles':
      return <Sparkles className={lucideClass} strokeWidth={1.8} aria-hidden="true" />;
    case 'leaf':
      return <Leaf className={lucideClass} strokeWidth={1.8} aria-hidden="true" />;
    case 'shopping-bag':
      return <ShoppingBag className={lucideClass} strokeWidth={1.8} aria-hidden="true" />;
    case 'shirt':
      return <Shirt className={lucideClass} strokeWidth={1.8} aria-hidden="true" />;
    case 'gift':
      return <Gift className={lucideClass} strokeWidth={1.8} aria-hidden="true" />;
    case 'star':
      return <Star className={lucideClass} strokeWidth={1.8} aria-hidden="true" />;
    case 'tag':
      return <Tag className={lucideClass} strokeWidth={1.8} aria-hidden="true" />;
    case 'gem':
      return <Gem className={lucideClass} strokeWidth={1.8} aria-hidden="true" />;
    case 'watch':
      return <Watch className={lucideClass} strokeWidth={1.8} aria-hidden="true" />;
    case 'smartphone':
      return <Smartphone className={lucideClass} strokeWidth={1.8} aria-hidden="true" />;
    case 'headphones':
      return <Headphones className={lucideClass} strokeWidth={1.8} aria-hidden="true" />;
    case 'home':
      return <Home className={lucideClass} strokeWidth={1.8} aria-hidden="true" />;
    case 'flower':
      return <Flower2 className={lucideClass} strokeWidth={1.8} aria-hidden="true" />;
    case 'package':
      return <Package className={lucideClass} strokeWidth={1.8} aria-hidden="true" />;
    case 'palette':
      return <Palette className={lucideClass} strokeWidth={1.8} aria-hidden="true" />;
    case 'heart':
      return <Heart className={lucideClass} strokeWidth={1.8} aria-hidden="true" />;
    case 'zap':
      return <Zap className={lucideClass} strokeWidth={1.8} aria-hidden="true" />;
    case 'crown':
      return <Crown className={lucideClass} strokeWidth={1.8} aria-hidden="true" />;
    case 'percent':
      return <Percent className={lucideClass} strokeWidth={1.8} aria-hidden="true" />;
    case 'nasi-lemak':
      return (
        <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" aria-hidden="true">
          {/* Banana leaf base */}
          <path
            d="M6.5 27.5C10 31.5 30 31.5 33.5 27.5C31 23.5 26 22 20 22C14 22 9 23.5 6.5 27.5Z"
            fill={active ? '#5DA875' : '#A9B8AC'}
            stroke={stroke}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          {/* Coconut rice mound */}
          <path
            d="M11 25C11.8 17.5 15.5 13 20 13C24.5 13 28.2 17.5 29 25H11Z"
            fill="#FFFFFF"
            stroke={stroke}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          {/* Sambal dollop */}
          <path
            d="M16.5 19.5C18 17.5 22 17.5 23.5 19.8C24.5 21.5 22.8 23.2 20 23.2C17.2 23.2 15.5 21.2 16.5 19.5Z"
            fill="#C94A38"
          />
          {/* Boiled egg half */}
          <ellipse cx="27.5" cy="24.5" rx="3.4" ry="2.4" fill="#FFFDF8" stroke={stroke} strokeWidth="1.2" />
          <circle cx="27.5" cy="24.5" r="1.2" fill="#E6A23C" />
          {/* Cucumber slice */}
          <circle cx="12.8" cy="25.5" r="2.2" fill="#8CD19D" stroke={stroke} strokeWidth="1.1" />
        </svg>
      );
    case 'roti-canai':
      return (
        <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" aria-hidden="true">
          {/* Flaky layered flatbread */}
          <ellipse
            cx="18"
            cy="23"
            rx="11.5"
            ry="8.5"
            fill={active ? '#F5D699' : '#EAE0CA'}
            stroke={stroke}
            strokeWidth="1.5"
          />
          {/* Crispy spiral fold layers */}
          <path
            d="M11.5 21.5C14 18.5 22 18.5 24.5 21.5M10.5 25C14.5 23 21.5 23 25.5 25M14.5 27.8C17 26.8 19.5 26.8 22 27.8"
            stroke={stroke}
            strokeWidth="1.3"
            strokeLinecap="round"
          />
          {/* Small curry / dhal dipping bowl */}
          <path
            d="M24.5 26.5H34.5C34.2 30.2 32.2 32 29.5 32C26.8 32 24.8 30.2 24.5 26.5Z"
            fill="#D97B29"
            stroke={stroke}
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          <ellipse cx="29.5" cy="26.5" rx="5" ry="1.6" fill="#E99A3E" stroke={stroke} strokeWidth="1.2" />
        </svg>
      );
    case 'shaved-ice':
      return (
        <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" aria-hidden="true">
          {/* Shaved ice dome (ABC / Cendol) */}
          <path
            d="M11 22.5C11 14 15.2 9.5 20 9.5C24.8 9.5 29 14 29 22.5H11Z"
            fill="#FFFFFF"
            stroke={stroke}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          {/* Rose & gula melaka syrup drizzle */}
          <path
            d="M14.5 14C16.5 16 18 12.5 20 15C22 17.5 23.5 13.5 25.5 15.5"
            stroke="#E15B78"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          {/* Cendol / corn / red bean toppings */}
          <circle cx="16" cy="19.5" r="1.2" fill="#5CB874" />
          <circle cx="20.5" cy="19" r="1.2" fill="#E8A938" />
          <circle cx="24.2" cy="19.8" r="1.2" fill="#9E3B33" />
          {/* Dessert bowl */}
          <path
            d="M9.5 22.5H30.5C29.8 27.8 25.8 30.5 20 30.5C14.2 30.5 10.2 27.8 9.5 22.5Z"
            fill={fillAccent}
            stroke={stroke}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          {/* Spoon handle */}
          <path d="M26 11.5L30.5 7.5" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'noodles':
      return (
        <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" aria-hidden="true">
          {/* Chopsticks */}
          <path d="M18 11L31 8.5M19 14.5L31.5 13" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
          {/* Noodle strands */}
          <path
            d="M15 21V13.5M18 21V13M21 21V13.5"
            stroke="#E5B25D"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          {/* Bowl */}
          <path
            d="M9 21H31C30.2 27.5 26 31 20 31C14 31 9.8 27.5 9 21Z"
            fill={fillAccent}
            stroke={stroke}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M15 31H25" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'goreng':
      return (
        <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" aria-hidden="true">
          {/* Wok steam */}
          <path
            d="M15.5 14C15.5 12 17 11.5 17 9.5M20.5 13.5C20.5 11.5 22 11 22 9M25 14.5C25 12.8 26.2 12.2 26.2 10.5"
            stroke={stroke}
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          {/* Wok handle */}
          <path d="M6.5 18.5L11.5 20.5" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
          {/* Wok body */}
          <path
            d="M10.5 20.5H31.5C30.5 26.5 26.5 29.5 21 29.5C15.5 29.5 11.5 26.5 10.5 20.5Z"
            fill={active ? 'var(--theme-tint)' : '#DCE0DC'}
            stroke={stroke}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* Flame under wok */}
          <path
            d="M18 33C18.8 31.2 20 30.8 21 31.8C22 30.8 23.2 31.2 24 33"
            stroke="#D97706"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'satay':
      return (
        <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" aria-hidden="true">
          {/* Skewer 1 */}
          <path d="M11 31L27 9" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
          <rect x="13.5" y="19.5" width="5" height="4" rx="1.2" transform="rotate(-53 13.5 19.5)" fill="#B86635" stroke={stroke} strokeWidth="1.2" />
          <rect x="17" y="14.8" width="5" height="4" rx="1.2" transform="rotate(-53 17 14.8)" fill="#C97942" stroke={stroke} strokeWidth="1.2" />
          <rect x="20.5" y="10.2" width="5" height="4" rx="1.2" transform="rotate(-53 20.5 10.2)" fill="#B86635" stroke={stroke} strokeWidth="1.2" />
          {/* Skewer 2 */}
          <path d="M19 32L31 15" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
          <rect x="21" y="23.5" width="4.8" height="3.8" rx="1.2" transform="rotate(-53 21 23.5)" fill="#C97942" stroke={stroke} strokeWidth="1.2" />
          <rect x="24.2" y="19" width="4.8" height="3.8" rx="1.2" transform="rotate(-53 24.2 19)" fill="#B86635" stroke={stroke} strokeWidth="1.2" />
        </svg>
      );
    case 'teh-tarik':
      return (
        <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" aria-hidden="true">
          {/* Frothy foam top */}
          <path
            d="M11.5 15C11.5 12.2 14 10.5 16.5 11.2C17.8 9.8 21.2 9.8 22.5 11.2C25 10.5 27.5 12.2 27.5 15H11.5Z"
            fill="#FFF7EB"
            stroke={stroke}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          {/* Mug body */}
          <path
            d="M12 15H27L25.8 30.5C25.7 31.5 24.8 32.2 23.8 32.2H15.2C14.2 32.2 13.3 31.5 13.2 30.5L12 15Z"
            fill="#C9884B"
            stroke={stroke}
            strokeWidth="1.5"
          />
          {/* Handle */}
          <path
            d="M27 18H29.8C31.2 18 32 19 32 20.5V24C32 25.5 31 26.5 29.5 26.5H26.2"
            stroke={stroke}
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'steak':
      return (
        <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" aria-hidden="true">
          {/* Sizzling platter */}
          <ellipse cx="20" cy="24" rx="13" ry="7.5" fill={fillAccent} stroke={stroke} strokeWidth="1.5" />
          {/* Grilled steak / chicken chop */}
          <path
            d="M11.5 22.5C11.5 18 16 16 21.5 16.5C26.5 17 29 19.5 28.5 23C28 26.2 24 27.5 19 27C14 26.5 11.5 25.2 11.5 22.5Z"
            fill="#9E5238"
            stroke={stroke}
            strokeWidth="1.4"
          />
          {/* Grill marks */}
          <path
            d="M15.5 19L19 24.5M19.5 18.5L23 24.5M23.5 19L26 23.5"
            stroke="#FFF4E8"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'burger':
      return (
        <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" aria-hidden="true">
          {/* Top bun */}
          <path
            d="M10 19.5C10.5 13.5 14.5 11 20 11C25.5 11 29.5 13.5 30 19.5H10Z"
            fill="#E3A857"
            stroke={stroke}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          {/* Lettuce wave */}
          <path d="M9.5 21.5C11.5 20.5 13.5 22.5 15.5 21.5C17.5 20.5 19.5 22.5 21.5 21.5C23.5 20.5 25.5 22.5 27.5 21.5C29 20.8 30 21.5 30.5 21.5" stroke="#58A86C" strokeWidth="1.8" strokeLinecap="round" />
          {/* Patty */}
          <rect x="9.5" y="23.2" width="21" height="3.6" rx="1.8" fill="#7D442B" stroke={stroke} strokeWidth="1.3" />
          {/* Bottom bun */}
          <path
            d="M10.5 27H29.5V28.5C29.5 29.8 28.4 30.8 27 30.8H13C11.6 30.8 10.5 29.8 10.5 28.5V27Z"
            fill="#E3A857"
            stroke={stroke}
            strokeWidth="1.4"
          />
        </svg>
      );
    case 'pasta':
      return (
        <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" aria-hidden="true">
          {/* Fork */}
          <path d="M27.5 9.5L21 17.5M25.2 8.5L22.8 11.5M29.5 11.2L27 14.2" stroke={stroke} strokeWidth="1.4" strokeLinecap="round" />
          {/* Pasta mound */}
          <path
            d="M11 24.5C11.5 18.5 15 16 20 16C25 16 28.5 18.5 29 24.5H11Z"
            fill="#F2C86B"
            stroke={stroke}
            strokeWidth="1.4"
          />
          {/* Sauce & basil */}
          <circle cx="19.5" cy="19.5" r="2.2" fill="#C94A38" />
          <circle cx="22" cy="18.2" r="1.2" fill="#58A86C" />
          {/* Plate */}
          <path d="M8.5 24.5H31.5C30.5 28 26.2 29.8 20 29.8C13.8 29.8 9.5 28 8.5 24.5Z" fill={fillAccent} stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      );
    case 'fries':
      return (
        <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" aria-hidden="true">
          {/* Crispy fries sticks */}
          <path
            d="M14 19V11M17 18.5V9.5M20 18.5V10.5M23 18.5V9.5M26 19V11.5"
            stroke="#E6B24C"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          {/* Fries carton */}
          <path
            d="M11 18.5H29L27 31H13L11 18.5Z"
            fill={active ? 'var(--theme-tint)' : '#EFEAE4'}
            stroke={stroke}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M15.5 24.5H24.5" stroke={stroke} strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case 'fish':
      return (
        <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" aria-hidden="true">
          {/* Tail */}
          <path
            d="M27.5 20L33 14.5V25.5L27.5 20Z"
            fill={active ? '#7BB6C9' : '#C8D3D6'}
            stroke={stroke}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          {/* Body */}
          <path
            d="M7.5 20C10.5 13.5 19.5 12.5 27.5 20C19.5 27.5 10.5 26.5 7.5 20Z"
            fill={active ? '#93C9D9' : '#DCE4E6'}
            stroke={stroke}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          {/* Gill & eye */}
          <path d="M16 16.5C17.2 18.8 17.2 21.2 16 23.5" stroke={stroke} strokeWidth="1.3" strokeLinecap="round" />
          <circle cx="12.2" cy="19" r="1.2" fill={stroke} />
        </svg>
      );
    case 'prawn':
      return (
        <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" aria-hidden="true">
          {/* Curled prawn body */}
          <path
            d="M27 14C22.5 10.5 14.5 11.5 11.5 17C9 21.8 11.5 28.5 18 29.5C22.5 30.2 26 27.8 26.5 24.5C26.8 22.5 25 21 23 21.5C20.5 22 18.5 20.5 19.2 18.2C19.8 16.2 22.5 16 25 17.2L27 14Z"
            fill="#E87A54"
            stroke={stroke}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          {/* Tail fan */}
          <path d="M25.5 24.5L30.5 23.5L29 27.5L25.5 24.5Z" fill="#D45D3A" stroke={stroke} strokeWidth="1.2" strokeLinejoin="round" />
          {/* Feelers */}
          <path d="M26.5 13.5C29 11 31.5 10.5 33 11.5M27.5 15C30 13.5 31.5 14 32.5 15.5" stroke={stroke} strokeWidth="1.2" strokeLinecap="round" />
          <circle cx="24" cy="14.2" r="1" fill="#181C19" />
        </svg>
      );
    case 'squid':
      return (
        <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" aria-hidden="true">
          {/* Squid mantle / head */}
          <path
            d="M20 8.5L27 17.5L24.5 23.5H15.5L13 17.5L20 8.5Z"
            fill={active ? '#F0B6C2' : '#E8D8DC'}
            stroke={stroke}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          {/* Eyes */}
          <circle cx="17.8" cy="20.5" r="1.1" fill={stroke} />
          <circle cx="22.2" cy="20.5" r="1.1" fill={stroke} />
          {/* Tentacles */}
          <path
            d="M16 23.5C15 27 13.5 29.5 14 31.5M18.6 23.5C18.2 27.2 18 29.8 18.5 32M21.4 23.5C21.8 27.2 22 29.8 21.5 32M24 23.5C25 27 26.5 29.5 26 31.5"
            stroke={stroke}
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'seafood':
      return (
        <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" aria-hidden="true">
          {/* Scallop / clam shell */}
          <path
            d="M9 22.5C9 14.8 13.8 10.5 20 10.5C26.2 10.5 31 14.8 31 22.5L24.5 29.5H15.5L9 22.5Z"
            fill={active ? '#F6D1B8' : '#ECE3DC'}
            stroke={stroke}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          {/* Shell ridges */}
          <path
            d="M20 10.8V28M14.5 13L17.5 28M25.5 13L22.5 28"
            stroke={stroke}
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <rect x="14.5" y="29" width="11" height="2.4" rx="1.2" fill={fillAccent} stroke={stroke} strokeWidth="1.2" />
        </svg>
      );
    case 'eggs':
      return (
        <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" aria-hidden="true">
          {/* Sunny-side-up egg white */}
          <path
            d="M12.5 15C15 10.5 22 9.5 26.5 13C31 16.5 32 23.5 27.5 27.5C23.5 31 15.5 31.5 11.5 27.5C7.5 23.5 10 19.5 12.5 15Z"
            fill="#FFFFFF"
            stroke={stroke}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          {/* Golden yolk */}
          <circle cx="20.5" cy="20.5" r="5.5" fill="#F2B134" stroke={stroke} strokeWidth="1.3" />
          <path d="M18.5 18.5C19.2 17.8 20.5 17.5 21.5 18" stroke="#FFF8E1" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );
    case 'fried-chicken':
      return (
        <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" aria-hidden="true">
          {/* Drumstick bone */}
          <path d="M22 22L28.5 28.5" stroke={stroke} strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="30" cy="27.5" r="2.2" fill="#FFFDF8" stroke={stroke} strokeWidth="1.2" />
          <circle cx="27.5" cy="30" r="2.2" fill="#FFFDF8" stroke={stroke} strokeWidth="1.2" />
          {/* Crispy meat */}
          <path
            d="M11 19C9.5 14.5 12.5 10 17.5 10.5C22.5 11 25.5 15.5 24 20.5C23 23.8 19.5 25.5 16 24.5C13 23.5 11.8 21.5 11 19Z"
            fill="#C97A36"
            stroke={stroke}
            strokeWidth="1.5"
          />
          <path d="M14.5 15C16 14 18 14 19.5 15" stroke="#F8D8A8" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );
    case 'boba':
      return (
        <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" aria-hidden="true">
          {/* Wide boba straw */}
          <path d="M21 13L23.5 6.5" stroke={stroke} strokeWidth="2.6" strokeLinecap="round" />
          {/* Dome lid */}
          <path d="M12.5 14.5C13 11 16 9.5 20 9.5C24 9.5 27 11 27.5 14.5H12.5Z" fill={fillAccent} stroke={stroke} strokeWidth="1.4" />
          {/* Milk tea cup */}
          <path d="M12.5 14.5H27.5L25.5 31.5H14.5L12.5 14.5Z" fill="#DFC2A2" stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
          {/* Tapioca pearls */}
          <circle cx="17" cy="28.2" r="1.4" fill="#3B2B23" />
          <circle cx="20.2" cy="29" r="1.4" fill="#3B2B23" />
          <circle cx="23.2" cy="28" r="1.4" fill="#3B2B23" />
          <circle cx="18.6" cy="25.8" r="1.3" fill="#3B2B23" />
          <circle cx="21.8" cy="25.8" r="1.3" fill="#3B2B23" />
        </svg>
      );
    case 'kaya-toast':
      return (
        <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" aria-hidden="true">
          {/* Toast slice */}
          <path
            d="M10.5 17C10.5 13 14.5 11 20 11C25.5 11 29.5 13 29.5 17V28.5C29.5 29.8 28.4 30.8 27 30.8H13C11.6 30.8 10.5 29.8 10.5 28.5V17Z"
            fill="#E8BE7B"
            stroke={stroke}
            strokeWidth="1.5"
          />
          {/* Butter pat & kaya spread */}
          <rect x="14.5" y="17.5" width="11" height="8" rx="1.8" fill="#88A85B" opacity="0.85" />
          <rect x="17" y="19" width="6" height="4.5" rx="1" fill="#FFF3C4" stroke={stroke} strokeWidth="1.1" />
        </svg>
      );
    case 'kuih':
      return (
        <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" aria-hidden="true">
          {/* Kuih Lapis diamond/layered block */}
          <path d="M10 18L20 12.5L30 18L20 23.5L10 18Z" fill="#E67A90" stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M10 18V25.5L20 31L30 25.5V18" fill="#FFF7EB" stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M10 21.8L20 27.2L30 21.8" stroke="#62B57B" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M20 23.5V31" stroke={stroke} strokeWidth="1.2" />
        </svg>
      );
    case 'dim-sum':
      return (
        <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" aria-hidden="true">
          {/* Two steamed pau buns */}
          <path d="M11 22C11 16.5 14 14 17 14C20 14 22 16.5 22 22H11Z" fill="#FFFDF8" stroke={stroke} strokeWidth="1.4" />
          <path d="M18 22C18 16.5 20.5 14 23.5 14C26.5 14 29 16.5 29 22H18Z" fill="#FFFDF8" stroke={stroke} strokeWidth="1.4" />
          {/* Bamboo steamer basket */}
          <rect x="8.5" y="22" width="23" height="8" rx="2.5" fill="#D9B47E" stroke={stroke} strokeWidth="1.5" />
          <path d="M8.5 26H31.5" stroke={stroke} strokeWidth="1.2" />
        </svg>
      );
    case 'claypot':
      return (
        <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" aria-hidden="true">
          {/* Steam */}
          <path d="M16 13.5C16 11.8 17.2 11.2 17.2 9.5M20.5 13C20.5 11.2 21.8 10.8 21.8 9M24.5 13.5C24.5 11.8 25.8 11.2 25.8 9.5" stroke={stroke} strokeWidth="1.3" strokeLinecap="round" />
          {/* Pot handles */}
          <path d="M8 21.5H10.5M29.5 21.5H32" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          {/* Claypot bowl */}
          <path d="M10.5 19H29.5V23.5C29.5 28 25.5 31 20 31C14.5 31 10.5 28 10.5 23.5V19Z" fill="#B66A4A" stroke={stroke} strokeWidth="1.5" />
          {/* Soup surface */}
          <ellipse cx="20" cy="19" rx="9.5" ry="2.2" fill="#E36E38" stroke={stroke} strokeWidth="1.3" />
        </svg>
      );
    case 'juice':
      return (
        <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" aria-hidden="true">
          {/* Citrus wheel on rim */}
          <circle cx="26.5" cy="13.5" r="4.2" fill="#F6B93B" stroke={stroke} strokeWidth="1.3" />
          {/* Straw */}
          <path d="M17.5 14L15 7.5" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" />
          {/* Glass */}
          <path d="M12.5 14H26.5L24.5 31H14.5L12.5 14Z" fill="#F8C456" stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M13 18H26" stroke="#FFF4D6" strokeWidth="1.3" />
        </svg>
      );
    case 'waffle':
      return (
        <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" aria-hidden="true">
          <circle cx="20" cy="20.5" r="10.5" fill="#E8B968" stroke={stroke} strokeWidth="1.5" />
          <path d="M13 17H27M12 21H28M13.5 25H26.5M16.5 12.5V28.5M20.5 11.5V29.5M24.5 13V28" stroke={stroke} strokeWidth="1.1" strokeLinecap="round" />
          <rect x="17.5" y="18" width="5" height="4.5" rx="1" fill="#FFF8DC" stroke={stroke} strokeWidth="1" />
        </svg>
      );
    case 'can-drink':
      return (
        <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" aria-hidden="true">
          <rect x="13" y="11" width="14" height="20" rx="2.5" fill={active ? '#E05A5A' : '#D9DADA'} stroke={stroke} strokeWidth="1.5" />
          <path d="M14.5 11L16 8.8H24L25.5 11" stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M13 17.5H27M13 24.5H27" stroke="#FFFFFF" strokeWidth="1.5" />
        </svg>
      );
    case 'salad':
      return (
        <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" aria-hidden="true">
          {/* Greens */}
          <circle cx="15" cy="18.5" r="4.2" fill="#6BBF7A" stroke={stroke} strokeWidth="1.2" />
          <circle cx="20.5" cy="16.5" r="4.5" fill="#82D18F" stroke={stroke} strokeWidth="1.2" />
          <circle cx="25.5" cy="18.5" r="4" fill="#6BBF7A" stroke={stroke} strokeWidth="1.2" />
          <circle cx="18.5" cy="19" r="1.6" fill="#E05A5A" />
          {/* Bowl */}
          <path d="M9.5 21.5H30.5C29.8 27.5 25.8 30.8 20 30.8C14.2 30.8 10.2 27.5 9.5 21.5Z" fill={fillAccent} stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      );
    case 'combo':
      return (
        <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" aria-hidden="true">
          {/* Drink cup on right */}
          <path d="M22.5 14H31L29.8 29.5H23.7L22.5 14Z" fill={fillAccent} stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M27 14L28.5 9" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
          {/* Mini burger on left */}
          <path d="M9 21.5C9.5 17.5 12 16 15.5 16C19 16 21.5 17.5 22 21.5H9Z" fill="#E3A857" stroke={stroke} strokeWidth="1.3" />
          <rect x="8.8" y="23.2" width="13.4" height="2.8" rx="1.4" fill="#7D442B" stroke={stroke} strokeWidth="1.2" />
          <path d="M9.5 26.2H21.5V28C21.5 29 20.7 29.5 19.8 29.5H11.2C10.3 29.5 9.5 29 9.5 28V26.2Z" fill="#E3A857" stroke={stroke} strokeWidth="1.3" />
        </svg>
      );
    case 'promo':
      return (
        <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" aria-hidden="true">
          <path
            d="M21 9.5H12.5C11.1 9.5 10 10.6 10 12V20.5L21 31.5L31.5 21L21 9.5Z"
            fill={active ? 'var(--theme-tint)' : '#F5E6D8'}
            stroke={stroke}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <circle cx="15" cy="14.5" r="1.5" fill={stroke} />
          <path d="M18 24L24.5 17.5" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="18.5" cy="18.5" r="1.2" fill={stroke} />
          <circle cx="24" cy="23.5" r="1.2" fill={stroke} />
        </svg>
      );
    case 'rilek':
      return (
        <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" aria-hidden="true">
          <path
            d="M12 13H26L24.2 31C24.1 32 23.2 32.8 22.2 32.8H15.8C14.8 32.8 13.9 32 13.8 31L12 13Z"
            fill="#7B4B3A"
            stroke={stroke}
            strokeWidth="1.6"
          />
          <path d="M12.5 18H25.5L24.5 27H13.5L12.5 18Z" fill="#E6D5C3" />
          <rect x="10.5" y="10.5" width="17" height="2.6" rx="1.3" fill="var(--theme-primary)" />
          <path d="M21 10.5L23.5 5.5" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="26.5" cy="26.5" r="5" fill="#D49B54" stroke={stroke} strokeWidth="1.3" />
          <circle cx="23.5" cy="22.8" r="1.8" fill="#D49B54" stroke={stroke} strokeWidth="1.2" />
          <circle cx="29.5" cy="22.8" r="1.8" fill="#D49B54" stroke={stroke} strokeWidth="1.2" />
          <circle cx="26.5" cy="27.2" r="1.6" fill="#FFF7EB" />
        </svg>
      );
    case 'cakes':
      return (
        <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" aria-hidden="true">
          <path
            d="M9 28H31V19L23.5 11.5L9 19V28Z"
            fill={fillAccent}
            stroke={stroke}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M9 19H31" stroke={stroke} strokeWidth="1.5" />
          <path d="M9 23.5H31" stroke={stroke} strokeWidth="1.3" strokeDasharray="2 2" />
          <circle cx="20.5" cy="12" r="2.2" fill={active ? 'var(--theme-primary)' : '#C98A4B'} />
        </svg>
      );
    case 'pastries':
      return (
        <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" aria-hidden="true">
          <path
            d="M9 25C10.5 17 15.5 13 20 13C24.5 13 29.5 17 31 25C29.5 27.5 26 28 24.5 25.5C23 27 17 27 15.5 25.5C14 28 10.5 27.5 9 25Z"
            fill={active ? 'var(--theme-tint)' : '#EFE7D8'}
            stroke={stroke}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M15.5 15L16.5 25.5M24.5 15L23.5 25.5"
            stroke={stroke}
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'kids':
      return (
        <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" aria-hidden="true">
          <circle cx="20" cy="21" r="9.5" fill={fillAccent} stroke={stroke} strokeWidth="1.6" />
          <path
            d="M8.5 21C8.5 19.5 9.5 18.5 10.5 18.5M31.5 21C31.5 19.5 30.5 18.5 29.5 18.5"
            stroke={stroke}
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <path
            d="M17.5 12C17.5 10 20 9.5 21.5 11C22.5 12 21 13.5 19.5 13"
            stroke={stroke}
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <circle cx="16.8" cy="20.2" r="1.1" fill={stroke} />
          <circle cx="23.2" cy="20.2" r="1.1" fill={stroke} />
          <path
            d="M17.5 24.2C18.5 25.5 21.5 25.5 22.5 24.2"
            stroke={stroke}
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'treasure':
      return (
        <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" aria-hidden="true">
          <path
            d="M10 17.5L15 12.5L20 17.5L25 12.5L30 17.5L20 28.5L10 17.5Z"
            fill={active ? 'var(--theme-primary)' : 'var(--theme-muted)'}
            stroke={stroke}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path
            d="M15 17.5L20 22.5L25 17.5"
            stroke="#FFFFFF"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'ceo':
      return (
        <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" aria-hidden="true">
          <path
            d="M13 13H27L25.2 31.5H14.8L13 13Z"
            fill="#232925"
            stroke={stroke}
            strokeWidth="1.5"
          />
          <path
            d="M11.5 10.5H28.5V13H11.5V10.5Z"
            fill="#232925"
            stroke={stroke}
            strokeWidth="1.4"
          />
          <path d="M14 8.5H26L27 10.5H13L14 8.5Z" fill="#3C453F" />
          <rect x="14.2" y="18.5" width="11.6" height="5" rx="1" fill="#FFFFFF" />
          <circle cx="20" cy="21" r="1.5" fill="var(--theme-primary)" />
        </svg>
      );
    case 'coconut':
      return (
        <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" aria-hidden="true">
          <path
            d="M12.5 13H26.5L24.8 31H14.2L12.5 13Z"
            fill={fillAccent}
            stroke={stroke}
            strokeWidth="1.6"
          />
          <path d="M11 11.5H28" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M13 20C16 18.8 22 21.2 26 19.5" stroke={stroke} strokeWidth="1.4" />
          <circle cx="25.5" cy="26.5" r="4.5" fill="#FFFFFF" stroke={stroke} strokeWidth="1.5" />
          <circle cx="25.5" cy="26.5" r="2.2" stroke={stroke} strokeWidth="1.2" />
        </svg>
      );
    case 'soe':
      return (
        <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" aria-hidden="true">
          <path
            d="M13.5 13H26.5L24.8 31H15.2L13.5 13Z"
            fill="#2A332D"
            stroke={stroke}
            strokeWidth="1.5"
          />
          <path d="M12 10.5H28V13H12V10.5Z" fill="#2A332D" />
          <rect x="14.3" y="18" width="11.4" height="5.5" fill="#FFFFFF" />
          <ellipse cx="20" cy="20.8" rx="2.2" ry="1.5" fill="var(--theme-primary)" />
        </svg>
      );
    case 'tea':
      return (
        <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" aria-hidden="true">
          <path
            d="M13 13H27L25 31.5H15L13 13Z"
            fill="#826148"
            stroke={stroke}
            strokeWidth="1.5"
          />
          <path d="M12 10.5H28V13H12V10.5Z" fill="#3B453F" />
          <path
            d="M14.5 17H25.5M14.8 21H25.2M15.2 25H24.8"
            stroke="#FFFFFF"
            strokeWidth="1"
            strokeDasharray="2 2"
          />
        </svg>
      );
    case 'matcha':
      return (
        <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" aria-hidden="true">
          <path
            d="M12.5 13H26.5L24.8 31H14.2L12.5 13Z"
            fill={active ? 'var(--theme-tint)' : '#ECEEEB'}
            stroke={stroke}
            strokeWidth="1.5"
          />
          <path d="M11.5 11H27.5" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" />
          <path
            d="M23 27C23 23.5 26 21 29.5 21C29.5 24.5 26.5 27 23 27Z"
            fill="#68B984"
            stroke={stroke}
            strokeWidth="1.3"
          />
        </svg>
      );
    case 'okmaya':
      return (
        <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" aria-hidden="true">
          <path
            d="M10 23H30C29.5 28 25.5 31 20 31C14.5 31 10.5 28 10 23Z"
            fill="#5E6B63"
            stroke={stroke}
            strokeWidth="1.5"
          />
          <circle cx="17" cy="17" r="5" fill={fillAccent} stroke={stroke} strokeWidth="1.4" />
          <path
            d="M21 15L29 12M21 18L29 16"
            stroke={stroke}
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
      );
    default:
      return <ShoppingBag className={lucideClass} strokeWidth={1.8} aria-hidden="true" />;
  }
};

// Minimal Blee.my cup leaf-bean emblem
const CupEmblem: React.FC<{ cx?: number; cy?: number; color?: string }> = ({
  cx = 55,
  cy = 82,
  color = '#FFFFFF',
}) => (
  <g opacity="0.82">
    <circle cx={cx} cy={cy} r="7" stroke={color} strokeWidth="1.6" fill="none" />
    <path
      d={`M${cx - 2.5} ${cy - 3}C${cx - 0.5} ${cy - 1} ${cx + 0.5} ${cy + 1} ${cx + 2.5} ${cy + 3}`}
      stroke={color}
      strokeWidth="1.5"
      strokeLinecap="round"
    />
  </g>
);

interface ProductIllustrationProps {
  type: IllustrationType;
}

export const ProductIllustration: React.FC<ProductIllustrationProps> = ({ type }) => {
  switch (type) {
    case 'linen-shirt':
      return (
        <div className="relative w-full h-[136px] rounded-2xl bg-[var(--theme-card)] group-hover:bg-[var(--theme-card-hover)] border border-[var(--theme-border)] group-hover:border-[var(--theme-border-strong)] group-hover:shadow-[0_6px_18px_rgba(24,28,25,0.06)] transition-all duration-300 flex items-center justify-center select-none overflow-hidden [&_svg]:transition-transform [&_svg]:duration-300 [&_svg]:ease-out group-hover:[&_svg]:scale-110 motion-reduce:[&_svg]:transform-none">
          <svg viewBox="0 0 120 120" className="w-[96px] h-[96px]" fill="none" aria-hidden="true">
            <path d="M40 24L22 36L30 54L40 48V96H80V48L90 54L98 36L80 24L69 30C66 34 54 34 51 30L40 24Z" fill="#E6DEC8" stroke="#A69B84" strokeWidth="1.8" strokeLinejoin="round" />
            <path d="M60 33V96" stroke="#C0B59D" strokeWidth="1.4" />
            <circle cx="60" cy="46" r="1.8" fill="#8E826A" />
            <circle cx="60" cy="60" r="1.8" fill="#8E826A" />
            <circle cx="60" cy="74" r="1.8" fill="#8E826A" />
            <rect x="65" y="45" width="10" height="11" rx="1.5" fill="#DDD3BA" stroke="#B5AA92" strokeWidth="1.2" />
          </svg>
        </div>
      );

    case 'canvas-tote':
      return (
        <div className="relative w-full h-[136px] rounded-2xl bg-[var(--theme-card)] group-hover:bg-[var(--theme-card-hover)] border border-[var(--theme-border)] group-hover:border-[var(--theme-border-strong)] group-hover:shadow-[0_6px_18px_rgba(24,28,25,0.06)] transition-all duration-300 flex items-center justify-center select-none overflow-hidden [&_svg]:transition-transform [&_svg]:duration-300 [&_svg]:ease-out group-hover:[&_svg]:scale-110 motion-reduce:[&_svg]:transform-none">
          <svg viewBox="0 0 120 120" className="w-[96px] h-[96px]" fill="none" aria-hidden="true">
            <path d="M44 44V32C44 23.2 51.2 16 60 16C68.8 16 76 23.2 76 32V44" stroke="#7A827C" strokeWidth="4" strokeLinecap="round" />
            <path d="M28 42H92L88 100C87.7 103.5 84.8 106 81.3 106H38.7C35.2 106 32.3 103.5 32 100L28 42Z" fill="#EFEAE0" stroke="#B7AEA0" strokeWidth="1.8" strokeLinejoin="round" />
            <rect x="44" y="64" width="32" height="16" rx="4" fill="var(--theme-primary)" opacity="0.88" />
            <line x1="52" y1="72" x2="68" y2="72" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </div>
      );

    case 'skincare-serum':
      return (
        <div className="relative w-full h-[136px] rounded-2xl bg-[var(--theme-card)] group-hover:bg-[var(--theme-card-hover)] border border-[var(--theme-border)] group-hover:border-[var(--theme-border-strong)] group-hover:shadow-[0_6px_18px_rgba(24,28,25,0.06)] transition-all duration-300 flex items-center justify-center select-none overflow-hidden [&_svg]:transition-transform [&_svg]:duration-300 [&_svg]:ease-out group-hover:[&_svg]:scale-110 motion-reduce:[&_svg]:transform-none">
          <svg viewBox="0 0 120 120" className="w-[96px] h-[96px]" fill="none" aria-hidden="true">
            <rect x="53" y="16" width="14" height="14" rx="5" fill="#3C3E3B" />
            <rect x="48" y="28" width="24" height="9" rx="2" fill="#E5E7E4" stroke="#B8BEB9" strokeWidth="1.4" />
            <rect x="38" y="37" width="44" height="65" rx="11" fill="#C98D52" stroke="#9D6835" strokeWidth="1.8" />
            <rect x="44" y="52" width="32" height="36" rx="4" fill="#FAF8F4" />
            <line x1="50" y1="64" x2="70" y2="64" stroke="#181C19" strokeWidth="2" strokeLinecap="round" />
            <line x1="53" y1="72" x2="67" y2="72" stroke="#7A827C" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </div>
      );

    case 'botanical-cream':
      return (
        <div className="relative w-full h-[136px] rounded-2xl bg-[var(--theme-card)] group-hover:bg-[var(--theme-card-hover)] border border-[var(--theme-border)] group-hover:border-[var(--theme-border-strong)] group-hover:shadow-[0_6px_18px_rgba(24,28,25,0.06)] transition-all duration-300 flex items-center justify-center select-none overflow-hidden [&_svg]:transition-transform [&_svg]:duration-300 [&_svg]:ease-out group-hover:[&_svg]:scale-110 motion-reduce:[&_svg]:transform-none">
          <svg viewBox="0 0 120 120" className="w-[96px] h-[96px]" fill="none" aria-hidden="true">
            <rect x="28" y="38" width="64" height="14" rx="4" fill="#3D5A4C" />
            <rect x="24" y="52" width="72" height="48" rx="10" fill="#F6F3EC" stroke="#C4BFB2" strokeWidth="1.8" />
            <rect x="34" y="64" width="52" height="24" rx="4" fill="#FFFFFF" stroke="#E2DDD1" strokeWidth="1.2" />
            <line x1="44" y1="74" x2="76" y2="74" stroke="#181C19" strokeWidth="2" strokeLinecap="round" />
            <line x1="50" y1="81" x2="70" y2="81" stroke="#8C948E" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </div>
      );

    case 'scented-candle':
      return (
        <div className="relative w-full h-[136px] rounded-2xl bg-[var(--theme-card)] group-hover:bg-[var(--theme-card-hover)] border border-[var(--theme-border)] group-hover:border-[var(--theme-border-strong)] group-hover:shadow-[0_6px_18px_rgba(24,28,25,0.06)] transition-all duration-300 flex items-center justify-center select-none overflow-hidden [&_svg]:transition-transform [&_svg]:duration-300 [&_svg]:ease-out group-hover:[&_svg]:scale-110 motion-reduce:[&_svg]:transform-none">
          <svg viewBox="0 0 120 120" className="w-[96px] h-[96px]" fill="none" aria-hidden="true">
            <path d="M60 18C64 25 66 29 66 33C66 36.5 63.3 39 60 39C56.7 39 54 36.5 54 33C54 29 56 25 60 18Z" fill="#F2A649" />
            <line x1="60" y1="39" x2="60" y2="46" stroke="#3A3A3A" strokeWidth="2" strokeLinecap="round" />
            <rect x="30" y="46" width="60" height="54" rx="8" fill="#E8E2D5" stroke="#B8B09E" strokeWidth="1.8" />
            <rect x="40" y="62" width="40" height="24" rx="3" fill="#FFFFFF" />
            <line x1="48" y1="72" x2="72" y2="72" stroke="#181C19" strokeWidth="2" strokeLinecap="round" />
            <line x1="52" y1="79" x2="68" y2="79" stroke="#8C948E" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </div>
      );

    case 'gift-hamper':
      return (
        <div className="relative w-full h-[136px] rounded-2xl bg-[var(--theme-card)] group-hover:bg-[var(--theme-card-hover)] border border-[var(--theme-border)] group-hover:border-[var(--theme-border-strong)] group-hover:shadow-[0_6px_18px_rgba(24,28,25,0.06)] transition-all duration-300 flex items-center justify-center select-none overflow-hidden [&_svg]:transition-transform [&_svg]:duration-300 [&_svg]:ease-out group-hover:[&_svg]:scale-110 motion-reduce:[&_svg]:transform-none">
          <svg viewBox="0 0 120 120" className="w-[96px] h-[96px]" fill="none" aria-hidden="true">
            <path d="M60 36C52 24 38 24 38 32C38 38 48 38 60 38C72 38 82 38 82 32C82 24 68 24 60 36Z" stroke="var(--theme-primary)" strokeWidth="3.5" strokeLinejoin="round" />
            <rect x="22" y="38" width="76" height="16" rx="4" fill="#F4EFE6" stroke="#B8B09E" strokeWidth="1.8" />
            <rect x="26" y="54" width="68" height="48" rx="5" fill="#EBE4D6" stroke="#B8B09E" strokeWidth="1.8" />
            <rect x="54" y="38" width="12" height="64" fill="var(--theme-primary)" opacity="0.9" />
          </svg>
        </div>
      );

    case 'insulated-tumbler':
      return (
        <div className="relative w-full h-[136px] rounded-2xl bg-[var(--theme-card)] group-hover:bg-[var(--theme-card-hover)] border border-[var(--theme-border)] group-hover:border-[var(--theme-border-strong)] group-hover:shadow-[0_6px_18px_rgba(24,28,25,0.06)] transition-all duration-300 flex items-center justify-center select-none overflow-hidden [&_svg]:transition-transform [&_svg]:duration-300 [&_svg]:ease-out group-hover:[&_svg]:scale-110 motion-reduce:[&_svg]:transform-none">
          <svg viewBox="0 0 120 120" className="w-[96px] h-[96px]" fill="none" aria-hidden="true">
            <rect x="44" y="18" width="32" height="12" rx="4" fill="#2F3532" />
            <path d="M38 30H82L78 98C77.8 102 74.5 105 70.5 105H49.5C45.5 105 42.2 102 42 98L38 30Z" fill="#6F8C7B" stroke="#4D6657" strokeWidth="1.8" />
            <line x1="48" y1="42" x2="48" y2="88" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" opacity="0.3" />
          </svg>
        </div>
      );

    case 'leather-cardholder':
      return (
        <div className="relative w-full h-[136px] rounded-2xl bg-[var(--theme-card)] group-hover:bg-[var(--theme-card-hover)] border border-[var(--theme-border)] group-hover:border-[var(--theme-border-strong)] group-hover:shadow-[0_6px_18px_rgba(24,28,25,0.06)] transition-all duration-300 flex items-center justify-center select-none overflow-hidden [&_svg]:transition-transform [&_svg]:duration-300 [&_svg]:ease-out group-hover:[&_svg]:scale-110 motion-reduce:[&_svg]:transform-none">
          <svg viewBox="0 0 120 120" className="w-[96px] h-[96px]" fill="none" aria-hidden="true">
            <rect x="22" y="34" width="76" height="54" rx="10" fill="#9E633C" stroke="#754627" strokeWidth="1.8" />
            <path d="M22 54H98" stroke="#754627" strokeWidth="1.8" />
            <path d="M22 68H98" stroke="#754627" strokeWidth="1.8" />
            <rect x="30" y="42" width="22" height="6" rx="2" fill="#D4A373" opacity="0.7" />
          </svg>
        </div>
      );

    case 'wireless-earbuds':
      return (
        <div className="relative w-full h-[136px] rounded-2xl bg-[var(--theme-card)] group-hover:bg-[var(--theme-card-hover)] border border-[var(--theme-border)] group-hover:border-[var(--theme-border-strong)] group-hover:shadow-[0_6px_18px_rgba(24,28,25,0.06)] transition-all duration-300 flex items-center justify-center select-none overflow-hidden [&_svg]:transition-transform [&_svg]:duration-300 [&_svg]:ease-out group-hover:[&_svg]:scale-110 motion-reduce:[&_svg]:transform-none">
          <svg viewBox="0 0 120 120" className="w-[96px] h-[96px]" fill="none" aria-hidden="true">
            <rect x="26" y="30" width="68" height="62" rx="18" fill="#F5F5F2" stroke="#C5C9C6" strokeWidth="2" />
            <line x1="26" y1="54" x2="94" y2="54" stroke="#D2D6D3" strokeWidth="1.8" />
            <circle cx="60" cy="68" r="3" fill="var(--theme-primary)" />
          </svg>
        </div>
      );

    case 'classic-watch':
      return (
        <div className="relative w-full h-[136px] rounded-2xl bg-[var(--theme-card)] group-hover:bg-[var(--theme-card-hover)] border border-[var(--theme-border)] group-hover:border-[var(--theme-border-strong)] group-hover:shadow-[0_6px_18px_rgba(24,28,25,0.06)] transition-all duration-300 flex items-center justify-center select-none overflow-hidden [&_svg]:transition-transform [&_svg]:duration-300 [&_svg]:ease-out group-hover:[&_svg]:scale-110 motion-reduce:[&_svg]:transform-none">
          <svg viewBox="0 0 120 120" className="w-[96px] h-[96px]" fill="none" aria-hidden="true">
            <rect x="48" y="14" width="24" height="24" rx="4" fill="#5A4636" />
            <rect x="48" y="82" width="24" height="24" rx="4" fill="#5A4636" />
            <circle cx="60" cy="60" r="26" fill="#FFFFFF" stroke="#8C948E" strokeWidth="3.5" />
            <line x1="60" y1="60" x2="60" y2="45" stroke="#181C19" strokeWidth="2.4" strokeLinecap="round" />
            <line x1="60" y1="60" x2="72" y2="64" stroke="#181C19" strokeWidth="2" strokeLinecap="round" />
            <circle cx="60" cy="60" r="2.5" fill="var(--theme-primary)" />
          </svg>
        </div>
      );

    case 'ceramic-vase':
      return (
        <div className="relative w-full h-[136px] rounded-2xl bg-[var(--theme-card)] group-hover:bg-[var(--theme-card-hover)] border border-[var(--theme-border)] group-hover:border-[var(--theme-border-strong)] group-hover:shadow-[0_6px_18px_rgba(24,28,25,0.06)] transition-all duration-300 flex items-center justify-center select-none overflow-hidden [&_svg]:transition-transform [&_svg]:duration-300 [&_svg]:ease-out group-hover:[&_svg]:scale-110 motion-reduce:[&_svg]:transform-none">
          <svg viewBox="0 0 120 120" className="w-[96px] h-[96px]" fill="none" aria-hidden="true">
            <path d="M48 26H72L68 42C78 52 84 68 78 94C76.5 100 71 104 60 104C49 104 43.5 100 42 94C36 68 42 52 52 42L48 26Z" fill="#ECE7DC" stroke="#BDB5A4" strokeWidth="1.8" strokeLinejoin="round" />
            <line x1="54" y1="48" x2="52" y2="96" stroke="#D5CEBF" strokeWidth="1.4" />
            <line x1="60" y1="46" x2="60" y2="98" stroke="#D5CEBF" strokeWidth="1.4" />
            <line x1="66" y1="48" x2="68" y2="96" stroke="#D5CEBF" strokeWidth="1.4" />
          </svg>
        </div>
      );

    case 'bundle-cardholder':
      return (
        <div className="relative w-full h-[136px] rounded-2xl bg-[var(--theme-card)] group-hover:bg-[var(--theme-card-hover)] border border-[var(--theme-border)] group-hover:border-[var(--theme-border-strong)] group-hover:shadow-[0_6px_18px_rgba(24,28,25,0.06)] transition-all duration-300 flex items-center justify-center select-none overflow-hidden [&_svg]:transition-transform [&_svg]:duration-300 [&_svg]:ease-out group-hover:[&_svg]:scale-110 motion-reduce:[&_svg]:transform-none">
          <svg viewBox="0 0 110 130" className="w-[94px] h-[112px]" aria-hidden="true">
            <path d="M28 28H82L75 114H35L28 28Z" fill="var(--theme-primary)" stroke="#CBD5D0" strokeWidth="1.5" />
            <path d="M28 28H82L81 42H29L28 28Z" fill="#E8D5C4" />
            <CupEmblem cx={55} cy={80} color="#FFFFFF" />
          </svg>
        </div>
      );

    case 'triple-choc':
      return (
        <div className="relative w-full h-[136px] rounded-2xl bg-[var(--theme-card)] group-hover:bg-[var(--theme-card-hover)] border border-[var(--theme-border)] group-hover:border-[var(--theme-border-strong)] group-hover:shadow-[0_6px_18px_rgba(24,28,25,0.06)] transition-all duration-300 flex items-center justify-center select-none overflow-hidden [&_svg]:transition-transform [&_svg]:duration-300 [&_svg]:ease-out group-hover:[&_svg]:scale-110 motion-reduce:[&_svg]:transform-none">
          <svg viewBox="0 0 110 130" className="w-[94px] h-[112px]" aria-hidden="true">
            <path d="M28 28H82L75 114H35L28 28Z" fill="#DFC7B4" stroke="#CBD5D0" strokeWidth="1.5" />
            <path d="M28 28H82L80 54H30L28 28Z" fill="#6B3D2E" />
            <path d="M32 82H78L75 114H35L32 82Z" fill="#522D21" />
            <CupEmblem cx={55} cy={72} color="#FFFFFF" />
          </svg>
        </div>
      );

    case 'white-choc':
      return (
        <div className="relative w-full h-[136px] rounded-2xl bg-[var(--theme-card)] group-hover:bg-[var(--theme-card-hover)] border border-[var(--theme-border)] group-hover:border-[var(--theme-border-strong)] group-hover:shadow-[0_6px_18px_rgba(24,28,25,0.06)] transition-all duration-300 flex items-center justify-center select-none overflow-hidden [&_svg]:transition-transform [&_svg]:duration-300 [&_svg]:ease-out group-hover:[&_svg]:scale-110 motion-reduce:[&_svg]:transform-none">
          <svg viewBox="0 0 110 130" className="w-[94px] h-[112px]" aria-hidden="true">
            <path d="M28 28H82L75 114H35L28 28Z" fill="#E8DCCB" stroke="#CBD5D0" strokeWidth="1.5" />
            <rect x="35" y="33" width="14" height="12" rx="2" fill="#F8F4EC" opacity="0.85" />
            <rect x="53" y="35" width="15" height="12" rx="2" fill="#F8F4EC" opacity="0.85" />
            <CupEmblem cx={55} cy={80} color="#8C6239" />
          </svg>
        </div>
      );

    case 'berry-frappe':
      return (
        <div className="relative w-full h-[136px] rounded-2xl bg-[var(--theme-card)] group-hover:bg-[var(--theme-card-hover)] border border-[var(--theme-border)] group-hover:border-[var(--theme-border-strong)] group-hover:shadow-[0_6px_18px_rgba(24,28,25,0.06)] transition-all duration-300 flex items-center justify-center select-none overflow-hidden [&_svg]:transition-transform [&_svg]:duration-300 [&_svg]:ease-out group-hover:[&_svg]:scale-110 motion-reduce:[&_svg]:transform-none">
          <svg viewBox="0 0 110 130" className="w-[94px] h-[112px]" aria-hidden="true">
            <path d="M28 28H82L75 114H35L28 28Z" fill="#E395A4" stroke="#CBD5D0" strokeWidth="1.5" />
            <path d="M28 28H82L81 44H29L28 28Z" fill="#FFFDF9" />
            <CupEmblem cx={55} cy={80} color="#FFFFFF" />
          </svg>
        </div>
      );

    case 'iced-americano':
      return (
        <div className="relative w-full h-[136px] rounded-2xl bg-[var(--theme-card)] group-hover:bg-[var(--theme-card-hover)] border border-[var(--theme-border)] group-hover:border-[var(--theme-border-strong)] group-hover:shadow-[0_6px_18px_rgba(24,28,25,0.06)] transition-all duration-300 flex items-center justify-center select-none overflow-hidden [&_svg]:transition-transform [&_svg]:duration-300 [&_svg]:ease-out group-hover:[&_svg]:scale-110 motion-reduce:[&_svg]:transform-none">
          <svg viewBox="0 0 110 130" className="w-[94px] h-[112px]" aria-hidden="true">
            <path d="M28 28H82L75 114H35L28 28Z" fill="#3B2316" stroke="#CBD5D0" strokeWidth="1.5" />
            <rect x="35" y="32" width="14" height="12" rx="2" fill="#7C533E" opacity="0.65" />
            <rect x="53" y="34" width="15" height="12" rx="2" fill="#7C533E" opacity="0.65" />
            <CupEmblem cx={55} cy={80} color="#FFFFFF" />
          </svg>
        </div>
      );

    case 'ceo-latte':
      return (
        <div className="relative w-full h-[136px] rounded-2xl bg-[var(--theme-card)] group-hover:bg-[var(--theme-card-hover)] border border-[var(--theme-border)] group-hover:border-[var(--theme-border-strong)] group-hover:shadow-[0_6px_18px_rgba(24,28,25,0.06)] transition-all duration-300 flex items-center justify-center select-none overflow-hidden [&_svg]:transition-transform [&_svg]:duration-300 [&_svg]:ease-out group-hover:[&_svg]:scale-110 motion-reduce:[&_svg]:transform-none">
          <svg viewBox="0 0 110 130" className="w-[94px] h-[112px]" aria-hidden="true">
            <path d="M28 28H82L75 114H35L28 28Z" fill="#C79F7B" stroke="#CBD5D0" strokeWidth="1.5" />
            <path d="M28 28H82L80 54H30L28 28Z" fill="#593522" />
            <CupEmblem cx={55} cy={80} color="#FFFFFF" />
          </svg>
        </div>
      );

    case 'velvet-creme':
      return (
        <div className="relative w-full h-[136px] rounded-2xl bg-[var(--theme-card)] group-hover:bg-[var(--theme-card-hover)] border border-[var(--theme-border)] group-hover:border-[var(--theme-border-strong)] group-hover:shadow-[0_6px_18px_rgba(24,28,25,0.06)] transition-all duration-300 flex items-center justify-center select-none overflow-hidden [&_svg]:transition-transform [&_svg]:duration-300 [&_svg]:ease-out group-hover:[&_svg]:scale-110 motion-reduce:[&_svg]:transform-none">
          <svg viewBox="0 0 110 130" className="w-[94px] h-[112px]" aria-hidden="true">
            <path d="M28 28H82L75 114H35L28 28Z" fill="#B68B66" stroke="#CBD5D0" strokeWidth="1.5" />
            <path d="M28 28H82L81 44H29L28 28Z" fill="#FAFAF8" />
            <CupEmblem cx={55} cy={80} color="#FFFFFF" />
          </svg>
        </div>
      );

    case 'matcha-latte':
      return (
        <div className="relative w-full h-[136px] rounded-2xl bg-[var(--theme-card)] group-hover:bg-[var(--theme-card-hover)] border border-[var(--theme-border)] group-hover:border-[var(--theme-border-strong)] group-hover:shadow-[0_6px_18px_rgba(24,28,25,0.06)] transition-all duration-300 flex items-center justify-center select-none overflow-hidden [&_svg]:transition-transform [&_svg]:duration-300 [&_svg]:ease-out group-hover:[&_svg]:scale-110 motion-reduce:[&_svg]:transform-none">
          <svg viewBox="0 0 110 130" className="w-[94px] h-[112px]" aria-hidden="true">
            <path d="M28 28H82L75 114H35L28 28Z" fill="#EAE5D9" stroke="#CBD5D0" strokeWidth="1.5" />
            <path d="M28 28H82L80 58H30L28 28Z" fill="#4D8A56" />
            <CupEmblem cx={55} cy={80} color="#14533C" />
          </svg>
        </div>
      );

    case 'burnt-cheesecake':
      return (
        <div className="relative w-full h-[136px] rounded-2xl bg-[var(--theme-card)] group-hover:bg-[var(--theme-card-hover)] border border-[var(--theme-border)] group-hover:border-[var(--theme-border-strong)] group-hover:shadow-[0_6px_18px_rgba(24,28,25,0.06)] transition-all duration-300 flex items-center justify-center select-none overflow-hidden [&_svg]:transition-transform [&_svg]:duration-300 [&_svg]:ease-out group-hover:[&_svg]:scale-110 motion-reduce:[&_svg]:transform-none">
          <svg viewBox="0 0 120 120" className="w-[98px] h-[98px]" aria-hidden="true">
            <ellipse cx="60" cy="94" rx="42" ry="7" fill="#E3E6E2" />
            <path d="M24 58L74 34L96 54V88H24V58Z" fill="#F4E2B8" stroke="#CBD5D0" strokeWidth="1.4" strokeLinejoin="round" />
            <path d="M24 58L74 34L96 54L24 58Z" fill="#6F3E21" />
            <path d="M74 34L96 54V60L74 42L24 62V58L74 34Z" fill="#8C532B" opacity="0.6" />
            <path d="M24 81H96V88H24V81Z" fill="#D9B67E" />
          </svg>
        </div>
      );

    case 'choco-cake':
      return (
        <div className="relative w-full h-[136px] rounded-2xl bg-[var(--theme-card)] group-hover:bg-[var(--theme-card-hover)] border border-[var(--theme-border)] group-hover:border-[var(--theme-border-strong)] group-hover:shadow-[0_6px_18px_rgba(24,28,25,0.06)] transition-all duration-300 flex items-center justify-center select-none overflow-hidden [&_svg]:transition-transform [&_svg]:duration-300 [&_svg]:ease-out group-hover:[&_svg]:scale-110 motion-reduce:[&_svg]:transform-none">
          <svg viewBox="0 0 120 120" className="w-[98px] h-[98px]" aria-hidden="true">
            <ellipse cx="60" cy="94" rx="42" ry="7" fill="#E3E6E2" />
            <path d="M24 56L72 34L96 52V88H24V56Z" fill="#5A3324" stroke="#CBD5D0" strokeWidth="1.4" strokeLinejoin="round" />
            <path d="M24 56L72 34L96 52L24 56Z" fill="#3B2017" />
            <rect x="24" y="65" width="72" height="4.5" fill="#7D4C3A" />
            <rect x="24" y="76" width="72" height="4.5" fill="#7D4C3A" />
            <path d="M24 56H96V60H24V56Z" fill="#2E1811" />
          </svg>
        </div>
      );

    case 'matcha-cake':
      return (
        <div className="relative w-full h-[136px] rounded-2xl bg-[var(--theme-card)] group-hover:bg-[var(--theme-card-hover)] border border-[var(--theme-border)] group-hover:border-[var(--theme-border-strong)] group-hover:shadow-[0_6px_18px_rgba(24,28,25,0.06)] transition-all duration-300 flex items-center justify-center select-none overflow-hidden [&_svg]:transition-transform [&_svg]:duration-300 [&_svg]:ease-out group-hover:[&_svg]:scale-110 motion-reduce:[&_svg]:transform-none">
          <svg viewBox="0 0 120 120" className="w-[98px] h-[98px]" aria-hidden="true">
            <ellipse cx="60" cy="94" rx="42" ry="7" fill="#E3E6E2" />
            <path d="M24 56L72 34L96 52V88H24V56Z" fill="#EAE6D9" stroke="#CBD5D0" strokeWidth="1.4" strokeLinejoin="round" />
            <path d="M24 56L72 34L96 52L24 56Z" fill="#4D8A56" />
            <rect x="24" y="62" width="72" height="3" fill="#6AA572" />
            <rect x="24" y="69" width="72" height="3" fill="#6AA572" />
            <rect x="24" y="76" width="72" height="3" fill="#6AA572" />
            <rect x="24" y="83" width="72" height="3" fill="#6AA572" />
          </svg>
        </div>
      );

    case 'tiramisu-cake':
      return (
        <div className="relative w-full h-[136px] rounded-2xl bg-[var(--theme-card)] group-hover:bg-[var(--theme-card-hover)] border border-[var(--theme-border)] group-hover:border-[var(--theme-border-strong)] group-hover:shadow-[0_6px_18px_rgba(24,28,25,0.06)] transition-all duration-300 flex items-center justify-center select-none overflow-hidden [&_svg]:transition-transform [&_svg]:duration-300 [&_svg]:ease-out group-hover:[&_svg]:scale-110 motion-reduce:[&_svg]:transform-none">
          <svg viewBox="0 0 120 120" className="w-[98px] h-[98px]" aria-hidden="true">
            <ellipse cx="60" cy="94" rx="42" ry="7" fill="#E3E6E2" />
            <rect x="26" y="46" width="68" height="42" rx="4" fill="#F5EFE2" stroke="#CBD5D0" strokeWidth="1.4" />
            <rect x="26" y="46" width="68" height="9" rx="3" fill="#6B3D2E" />
            <rect x="26" y="65" width="68" height="7" fill="#8C5843" />
            <rect x="26" y="80" width="68" height="8" rx="2" fill="#5A3324" />
          </svg>
        </div>
      );

    case 'croissant':
      return (
        <div className="relative w-full h-[136px] rounded-2xl bg-[var(--theme-card)] group-hover:bg-[var(--theme-card-hover)] border border-[var(--theme-border)] group-hover:border-[var(--theme-border-strong)] group-hover:shadow-[0_6px_18px_rgba(24,28,25,0.06)] transition-all duration-300 flex items-center justify-center select-none overflow-hidden [&_svg]:transition-transform [&_svg]:duration-300 [&_svg]:ease-out group-hover:[&_svg]:scale-110 motion-reduce:[&_svg]:transform-none">
          <svg viewBox="0 0 120 120" className="w-[98px] h-[98px]" aria-hidden="true">
            <ellipse cx="60" cy="92" rx="42" ry="7" fill="#E3E6E2" />
            <path
              d="M20 76C23 50 40 36 60 36C80 36 97 50 100 76C96 86 84 87 79 78C73 83 47 83 41 78C36 87 24 86 20 76Z"
              fill="#D49549"
              stroke="#B57630"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <path
              d="M44 40C42 54 42 68 43 79M76 40C78 54 78 68 77 79"
              stroke="#A86B27"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <path
              d="M52 44C56 41 64 41 68 44"
              stroke="#ECC07B"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </svg>
        </div>
      );

    case 'pain-au-chocolat':
      return (
        <div className="relative w-full h-[136px] rounded-2xl bg-[var(--theme-card)] group-hover:bg-[var(--theme-card-hover)] border border-[var(--theme-border)] group-hover:border-[var(--theme-border-strong)] group-hover:shadow-[0_6px_18px_rgba(24,28,25,0.06)] transition-all duration-300 flex items-center justify-center select-none overflow-hidden [&_svg]:transition-transform [&_svg]:duration-300 [&_svg]:ease-out group-hover:[&_svg]:scale-110 motion-reduce:[&_svg]:transform-none">
          <svg viewBox="0 0 120 120" className="w-[98px] h-[98px]" aria-hidden="true">
            <ellipse cx="60" cy="92" rx="42" ry="7" fill="#E3E6E2" />
            <rect x="24" y="44" width="72" height="44" rx="12" fill="#CFA05A" stroke="#AC7B36" strokeWidth="1.5" />
            <path d="M36 44V88M84 44V88" stroke="#B6843E" strokeWidth="1.3" opacity="0.65" />
            <rect x="34" y="64" width="16" height="9" rx="4.5" fill="#4D2B1E" />
            <rect x="70" y="64" width="16" height="9" rx="4.5" fill="#4D2B1E" />
            <path d="M36 52H84" stroke="#E7C282" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
        </div>
      );

    case 'cinnamon-roll':
      return (
        <div className="relative w-full h-[136px] rounded-2xl bg-[var(--theme-card)] group-hover:bg-[var(--theme-card-hover)] border border-[var(--theme-border)] group-hover:border-[var(--theme-border-strong)] group-hover:shadow-[0_6px_18px_rgba(24,28,25,0.06)] transition-all duration-300 flex items-center justify-center select-none overflow-hidden [&_svg]:transition-transform [&_svg]:duration-300 [&_svg]:ease-out group-hover:[&_svg]:scale-110 motion-reduce:[&_svg]:transform-none">
          <svg viewBox="0 0 120 120" className="w-[98px] h-[98px]" aria-hidden="true">
            <ellipse cx="60" cy="94" rx="40" ry="7" fill="#E3E6E2" />
            <ellipse cx="60" cy="64" rx="34" ry="26" fill="#C98A4B" stroke="#9B622F" strokeWidth="1.5" />
            <path
              d="M60 64C60 59 66 57 69 61C73 66 67 74 59 74C49 74 44 65 47 56C51 46 65 44 74 50C82 56 83 70 74 79"
              stroke="#6B3D23"
              strokeWidth="2.6"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M42 54Q54 46 66 52T84 58"
              stroke="#FFFDF9"
              strokeWidth="4"
              strokeLinecap="round"
              opacity="0.92"
              fill="none"
            />
          </svg>
        </div>
      );

    case 'berry-danish':
      return (
        <div className="relative w-full h-[136px] rounded-2xl bg-[var(--theme-card)] group-hover:bg-[var(--theme-card-hover)] border border-[var(--theme-border)] group-hover:border-[var(--theme-border-strong)] group-hover:shadow-[0_6px_18px_rgba(24,28,25,0.06)] transition-all duration-300 flex items-center justify-center select-none overflow-hidden [&_svg]:transition-transform [&_svg]:duration-300 [&_svg]:ease-out group-hover:[&_svg]:scale-110 motion-reduce:[&_svg]:transform-none">
          <svg viewBox="0 0 120 120" className="w-[98px] h-[98px]" aria-hidden="true">
            <ellipse cx="60" cy="94" rx="40" ry="7" fill="#E3E6E2" />
            <rect
              x="25"
              y="40"
              width="70"
              height="48"
              rx="16"
              fill="#D9A45B"
              stroke="#B57E38"
              strokeWidth="1.5"
            />
            <ellipse cx="60" cy="64" rx="22" ry="15" fill="#F8EBC7" />
            <ellipse cx="60" cy="64" rx="15" ry="10" fill="#B83B5E" />
            <circle cx="54" cy="62" r="3.2" fill="#7B2243" />
            <circle cx="65" cy="64" r="3.5" fill="#D94B6F" />
            <circle cx="59" cy="68" r="2.6" fill="#7B2243" />
          </svg>
        </div>
      );

    case 'default-product':
    default:
      return (
        <div className="relative w-full h-[136px] rounded-2xl bg-[var(--theme-card)] group-hover:bg-[var(--theme-card-hover)] border border-[var(--theme-border)] group-hover:border-[var(--theme-border-strong)] group-hover:shadow-[0_6px_18px_rgba(24,28,25,0.06)] transition-all duration-300 flex items-center justify-center select-none overflow-hidden [&_svg]:transition-transform [&_svg]:duration-300 [&_svg]:ease-out group-hover:[&_svg]:scale-110 motion-reduce:[&_svg]:transform-none">
          <svg viewBox="0 0 120 120" className="w-[92px] h-[92px]" fill="none" aria-hidden="true">
            <path d="M44 46V36C44 27.2 51.2 20 60 20C68.8 20 76 27.2 76 36V46" stroke="var(--theme-primary)" strokeWidth="4" strokeLinecap="round" opacity="0.85" />
            <path d="M30 44H90L86 98C85.7 101.5 82.8 104 79.3 104H40.7C37.2 104 34.3 101.5 34 98L30 44Z" fill="#EFEAE0" stroke="#C4BDB0" strokeWidth="1.8" strokeLinejoin="round" />
            <circle cx="48" cy="58" r="2.8" fill="var(--theme-primary)" opacity="0.7" />
            <circle cx="72" cy="58" r="2.8" fill="var(--theme-primary)" opacity="0.7" />
          </svg>
        </div>
      );
  }
};

interface CollabHeroBannerProps {
  onSelectBanner: () => void;
}

export const CollabHeroBanner: React.FC<CollabHeroBannerProps> = ({ onSelectBanner }) => {
  const bannerGradId = useId();
  return (
    <button
      type="button"
      onClick={onSelectBanner}
      aria-label="Explore Cozy Choco Series"
      className="w-full h-[108px] md:h-[122px] rounded-2xl overflow-hidden relative text-left border border-[var(--theme-border-strong)] focus-visible:outline-2 focus-visible:outline-[var(--theme-primary)] active:scale-[0.99] transition-all cursor-pointer"
    >
      <svg
        viewBox="0 0 340 112"
        className="w-full h-full object-cover"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={bannerGradId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--theme-primary)" />
            <stop offset="100%" stopColor="var(--theme-banner-end)" />
          </linearGradient>
        </defs>
        <rect width="340" height="112" fill={`url(#${bannerGradId})`} />
        <path d="M0 78Q95 62 185 78T340 72V112H0Z" fill="#ECE7D9" />
        <circle cx="95" cy="18" r="14" fill="var(--theme-tint)" opacity="0.22" />
        <circle cx="112" cy="16" r="17" fill="var(--theme-tint)" opacity="0.22" />
        <circle cx="130" cy="20" r="12" fill="var(--theme-tint)" opacity="0.22" />
        <circle cx="215" cy="22" r="12" fill="var(--theme-tint)" opacity="0.18" />
        <circle cx="232" cy="18" r="15" fill="var(--theme-tint)" opacity="0.18" />

        <text
          x="330"
          y="16"
          textAnchor="end"
          fontSize="7.5"
          fontWeight="800"
          fill="var(--theme-tint)"
          letterSpacing="0.5"
        >
          SEASONAL <tspan opacity="0.55">·</tspan> Cozy Choco Series
        </text>

        <g transform="translate(10, 12)">
          <rect x="0" y="0" width="84" height="44" rx="14" fill="#FFFDF7" stroke="#5A3825" strokeWidth="2.2" />
          <circle cx="84" cy="14" r="5" fill="var(--theme-primary)" />
          <circle cx="84" cy="24" r="5" fill="var(--theme-primary)" />
          <circle cx="84" cy="34" r="5" fill="var(--theme-primary)" />
          <text
            x="40"
            y="20"
            textAnchor="middle"
            fontSize="11.5"
            fontWeight="900"
            fill="#4D3020"
            fontFamily="Georgia, serif"
          >
            brb, busy
          </text>
          <text
            x="40"
            y="34"
            textAnchor="middle"
            fontSize="11.5"
            fontWeight="900"
            fill="#4D3020"
            fontFamily="Georgia, serif"
          >
            resting...
          </text>
        </g>

        <circle cx="72" cy="84" r="7" fill="#F59E0B" stroke="#5A3825" strokeWidth="1.6" />
        <g transform="translate(86, 54) scale(0.66)">
          <circle cx="17" cy="16" r="7.5" fill="#FFF9EE" stroke="#5A3825" strokeWidth="2.2" />
          <circle cx="47" cy="16" r="7.5" fill="#FFF9EE" stroke="#5A3825" strokeWidth="2.2" />
          <ellipse cx="32" cy="52" rx="15" ry="14" fill="#FFF9EE" stroke="#5A3825" strokeWidth="2.2" />
          <ellipse cx="32" cy="28" rx="19" ry="15.5" fill="#FFF9EE" stroke="#5A3825" strokeWidth="2.2" />
          <circle cx="24.5" cy="26" r="2.1" fill="#5A3825" />
          <circle cx="39.5" cy="26" r="2.1" fill="#5A3825" />
          <ellipse cx="32" cy="31" rx="5" ry="4" fill="#FFFFFF" />
        </g>

        <g transform="translate(124, 16) scale(1.08)">
          <circle cx="17" cy="16" r="7.5" fill="#C98A4B" stroke="#5A3825" strokeWidth="2.2" />
          <circle cx="17" cy="16" r="3.8" fill="#F4C462" />
          <circle cx="47" cy="16" r="7.5" fill="#C98A4B" stroke="#5A3825" strokeWidth="2.2" />
          <circle cx="47" cy="16" r="3.8" fill="#F4C462" />
          <ellipse cx="32" cy="52" rx="15" ry="14" fill="#C98A4B" stroke="#5A3825" strokeWidth="2.2" />
          <ellipse cx="32" cy="28" rx="19" ry="15.5" fill="#C98A4B" stroke="#5A3825" strokeWidth="2.2" />
          <circle cx="24.5" cy="26" r="2.1" fill="#5A3825" />
          <circle cx="39.5" cy="26" r="2.1" fill="#5A3825" />
          <ellipse cx="32" cy="31" rx="5.5" ry="4.3" fill="#FFFDF9" />
          <ellipse cx="32" cy="29.6" rx="2" ry="1.4" fill="#5A3825" />
          <rect x="26" y="45" width="12" height="14" rx="2" fill="var(--theme-primary)" stroke="#5A3825" strokeWidth="1.6" />
          <circle cx="32" cy="52" r="2.2" fill="#FFFFFF" />
        </g>

        <g transform="translate(188, 44)">
          <ellipse cx="30" cy="40" rx="28" ry="14" fill="#FFFDF9" stroke="#5A3825" strokeWidth="1.8" />
          <ellipse cx="30" cy="30" rx="19" ry="13" fill="var(--theme-primary-hover)" stroke="#181C19" strokeWidth="1.8" />
          <rect x="23" y="34" width="12" height="15" rx="2" fill="#8C5843" stroke="#5A3825" strokeWidth="1.5" />
        </g>

        <g transform="translate(242, 20)">
          <path d="M6 16H94L84 102H16L6 16Z" fill="#DFC7B4" stroke="#CBD5D0" strokeWidth="1.5" />
          <path d="M6 16H94L90 48H10L6 16Z" fill="#7A4938" />
          <ellipse cx="50" cy="16" rx="44" ry="8" fill="#8C5845" stroke="#5A3527" strokeWidth="1.5" />
        </g>
      </svg>
    </button>
  );
};

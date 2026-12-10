// Тематичні персонажі для аватара.
import { tr } from '../i18n';

export const AVATARS: { id: string; name: string; src: any }[] = [
  { id: 'caesar', name: tr("Цезар"), src: require('../../assets/avatars/caesar.jpg') },
  { id: 'centurion', name: tr("Центуріон-воїн"), src: require('../../assets/avatars/centurion.jpg') },
  { id: 'spartan', name: tr("Спартанець"), src: require('../../assets/avatars/spartan.jpg') },
  { id: 'amazon', name: tr("Амазонка"), src: require('../../assets/avatars/amazon.jpg') },
  { id: 'lion', name: tr("Лев"), src: require('../../assets/avatars/lion.jpg') },
  { id: 'wolf', name: tr("Вовк"), src: require('../../assets/avatars/wolf.jpg') },
  { id: 'faun', name: tr("Фавн"), src: require('../../assets/avatars/faun.jpg') },
  { id: 'golden', name: tr("Золотий воїн"), src: require('../../assets/avatars/golden.jpg') },
  { id: 'mask', name: tr("Золота маска"), src: require('../../assets/avatars/mask.jpg') },
];

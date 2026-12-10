// Тематичні персонажі для аватара. Решту додає tools/import-avatars.py з аркуша.
import { tr } from '../i18n';

export const AVATARS: { id: string; name: string; src: any }[] = [
  { id: 'caesar', name: tr("Цезар"), src: require('../../assets/avatars/caesar.jpg') },
];

// Аватари: мармуровий Цезар і золоті медальйони.
// Мармурові голови: Cleveland Museum of Art, Open Access (CC0).
// Малюнки медальйонів: game-icons.net (Lorc, Delapouite, Skoll, Cathelineau), ліцензія CC BY 3.0.
import { tr } from '../i18n';

export const AVATARS: { id: string; name: string; src: any }[] = [
  { id: 'caesar', name: tr("Цезар"), src: require('../../assets/avatars/caesar.jpg') },
  { id: 's-noble', name: tr("Філософ"), src: require('../../assets/avatars/s-noble.jpg') },
  { id: 's-vespasian', name: tr("Консул"), src: require('../../assets/avatars/s-vespasian.jpg') },
  { id: 's-gallus', name: tr("Сенатор"), src: require('../../assets/avatars/s-gallus.jpg') },
  { id: 's-alexander', name: tr("Александр"), src: require('../../assets/avatars/s-alexander.jpg') },
  { id: 's-general', name: tr("Легат"), src: require('../../assets/avatars/s-general.jpg') },
  { id: 's-senator', name: tr("Трибун"), src: require('../../assets/avatars/s-senator.jpg') },
  { id: 's-bearded', name: tr("Ветеран"), src: require('../../assets/avatars/s-bearded.jpg') },
  { id: 'm-centurion-helmet', name: tr("Центуріон"), src: require('../../assets/avatars/m-centurion-helmet.jpg') },
  { id: 'm-spartan-helmet', name: tr("Гопліт"), src: require('../../assets/avatars/m-spartan-helmet.jpg') },
  { id: 'm-crested-helmet', name: tr("Спартанець"), src: require('../../assets/avatars/m-crested-helmet.jpg') },
  { id: 'm-caesar', name: tr("Імператор"), src: require('../../assets/avatars/m-caesar.jpg') },
  { id: 'm-roman-shield', name: tr("Щит легіону"), src: require('../../assets/avatars/m-roman-shield.jpg') },
  { id: 'm-gladius', name: tr("Гладіус"), src: require('../../assets/avatars/m-gladius.jpg') },
  { id: 'm-eagle-emblem', name: tr("Орел легіону"), src: require('../../assets/avatars/m-eagle-emblem.jpg') },
  { id: 'm-lion', name: tr("Лев"), src: require('../../assets/avatars/m-lion.jpg') },
  { id: 'm-wolf-head', name: tr("Вовчиця"), src: require('../../assets/avatars/m-wolf-head.jpg') },
  { id: 'm-griffin-symbol', name: tr("Грифон"), src: require('../../assets/avatars/m-griffin-symbol.jpg') },
  { id: 'm-pegasus', name: tr("Пегас"), src: require('../../assets/avatars/m-pegasus.jpg') },
  { id: 'm-medusa-head', name: tr("Медуза"), src: require('../../assets/avatars/m-medusa-head.jpg') },
  { id: 'm-bull', name: tr("Бик"), src: require('../../assets/avatars/m-bull.jpg') },
  { id: 'm-trident', name: tr("Тризуб Нептуна"), src: require('../../assets/avatars/m-trident.jpg') },
  { id: 'm-coliseum', name: tr("Колізей"), src: require('../../assets/avatars/m-coliseum.jpg') },
  { id: 'm-strong-man', name: tr("Атлет"), src: require('../../assets/avatars/m-strong-man.jpg') },
];

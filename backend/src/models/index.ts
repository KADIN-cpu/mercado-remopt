import { Order } from './Order';
import { OrderItem } from './OrderItem';
import { Product } from './Product';
import { Session } from './Session';
import { ShippingSettings } from './ShippingSettings';
import { User } from './User';

Order.hasMany(OrderItem, { as: 'items', foreignKey: 'orderId' });
OrderItem.belongsTo(Order, { foreignKey: 'orderId' });
OrderItem.belongsTo(Product, { as: 'product', foreignKey: 'productId' });

User.hasMany(Session, { foreignKey: 'userId' });
Session.belongsTo(User, { as: 'user', foreignKey: 'userId' });

export { Order, OrderItem, Product, Session, ShippingSettings, User };

import { Order } from './Order';
import { OrderItem } from './OrderItem';
import { Product } from './Product';

Order.hasMany(OrderItem, { as: 'items', foreignKey: 'orderId' });
OrderItem.belongsTo(Order, { foreignKey: 'orderId' });
OrderItem.belongsTo(Product, { as: 'product', foreignKey: 'productId' });

export { Order, OrderItem, Product };

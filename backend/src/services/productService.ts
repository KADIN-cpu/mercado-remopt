import { Op, type WhereOptions } from 'sequelize';
import { Product } from '../models';

export interface ProductDTO {
  id: number;
  name: string;
  priceCents: number;
  stock: number;
}

export function toProductDTO(product: Product): ProductDTO {
  return {
    id: product.id,
    name: product.name,
    priceCents: product.priceCents,
    stock: product.stock,
  };
}

/** Lista os produtos em ordem alfabética, com busca opcional por nome. */
export async function listProducts(search?: string): Promise<ProductDTO[]> {
  const term = search?.trim();
  const where: WhereOptions<Product> = term ? { name: { [Op.iLike]: `%${escapeLike(term)}%` } } : {};

  const products = await Product.findAll({ where, order: [['name', 'ASC']] });
  return products.map(toProductDTO);
}

// Impede que % e _ digitados na busca funcionem como curingas do LIKE.
function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}

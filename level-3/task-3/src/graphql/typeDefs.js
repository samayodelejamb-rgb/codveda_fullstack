const typeDefs = `#graphql
  enum Role {
    user
    admin
  }

  type User {
    id: ID!
    name: String!
    email: String!
    role: Role!
    createdAt: String
  }

  type AuthPayload {
    token: String!
    user: User!
  }

  type Category {
    id: ID!
    name: String!
    description: String
    products: [Product!]!
  }

  type Product {
    id: ID!
    name: String!
    price: Float!
    stock: Int!
    categoryId: Int!
    category: Category
    createdAt: String
  }

  type ProductPage {
    total: Int!
    page: Int!
    limit: Int!
    totalPages: Int!
    items: [Product!]!
  }

  type DeletePayload {
    deleted: Boolean!
    id: ID!
  }

  input ProductInput {
    name: String!
    price: Float!
    stock: Int = 0
    categoryId: Int!
  }

  input UpdateProductInput {
    name: String
    price: Float
    stock: Int
    categoryId: Int
  }

  type Query {
    me: User
    users: [User!]!
    categories: [Category!]!
    category(id: ID!): Category
    products(page: Int = 1, limit: Int = 10, categoryId: Int, search: String): ProductPage!
    product(id: ID!): Product
  }

  type Mutation {
    signup(name: String!, email: String!, password: String!, adminKey: String): AuthPayload!
    login(email: String!, password: String!): AuthPayload!
    createCategory(name: String!, description: String): Category!
    deleteCategory(id: ID!): DeletePayload!
    createProduct(input: ProductInput!): Product!
    updateProduct(id: ID!, input: UpdateProductInput!): Product!
    deleteProduct(id: ID!): DeletePayload!
  }
`;

module.exports = typeDefs;
export enum TransactionType {
  INCOME = 'INCOME',
  EXPENSE = 'EXPENSE',
}

export type Category = 'Alimentação' | 'Transporte' | 'Salário' | 'Moradia' | 'Lazer' | 'Saúde' | 'Educação' | 'Outros';

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  description: string;
  category: Category;
  date: Date;
}

export interface ParsedTransaction {
    type: TransactionType;
    amount: number;
    description: string;
    category: Category;
}

export type AssetType = 'CASH' | 'BANK' | 'INVESTMENT';

export interface Asset {
  id: string;
  type: AssetType;
  name: string;
  amount: number;
}

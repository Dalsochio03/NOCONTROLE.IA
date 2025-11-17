import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import type { Transaction, ParsedTransaction, Asset, AssetType } from './types';
import { TransactionType } from './types';
import { processTransaction, getFinancialAdvice } from './services/geminiService';
import { CategoryIcon, PlusIcon, MicrophoneIcon, PaperAirplaneIcon, LoadingSpinner, TrashIcon, AssetTypeIcon } from './components/icons';

// Fix: Add type definitions for the Web Speech API to resolve 'SpeechRecognition' not found errors.
interface SpeechRecognitionEvent extends Event {
    readonly resultIndex: number;
    readonly results: SpeechRecognitionResultList;
}
interface SpeechRecognitionResultList {
    readonly length: number;
    item(index: number): SpeechRecognitionResult;
    [index: number]: SpeechRecognitionResult;
}
interface SpeechRecognitionResult {
    readonly length: number;
    item(index: number): SpeechRecognitionAlternative;
    [index: number]: SpeechRecognitionAlternative;
}
interface SpeechRecognitionAlternative {
    readonly transcript: string;
}
interface SpeechRecognitionErrorEvent extends Event {
    readonly error: string;
    readonly message: string;
}
interface SpeechRecognitionStatic {
    new(): SpeechRecognition;
}
interface SpeechRecognition extends EventTarget {
    lang: string;
    continuous: boolean;
    interimResults: boolean;
    onstart: () => void;
    onend: () => void;
    onerror: (event: SpeechRecognitionErrorEvent) => void;
    onresult: (event: SpeechRecognitionEvent) => void;
    start: () => void;
    stop: () => void;
}
declare global {
    interface Window {
        SpeechRecognition: SpeechRecognitionStatic;
        webkitSpeechRecognition: SpeechRecognitionStatic;
    }
}


// --- LOGIN COMPONENT ---
interface LoginProps {
    onLogin: () => void;
}
const Login: React.FC<LoginProps> = ({ onLogin }) => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');

    const handleLogin = (e: React.FormEvent) => {
        e.preventDefault();
        if (username === 'vitor' && password === 'Vsaj0304') {
            onLogin();
        } else {
            setError('Nome de usuário ou senha inválidos.');
        }
    };

    return (
        <div className="min-h-screen bg-gray-900 text-gray-200 font-sans flex items-center justify-center p-4">
            <div className="w-full max-w-sm">
                <header className="mb-8">
                    <h1 className="text-3xl sm:text-4xl font-bold text-center text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-teal-400">
                        NOCONTROLE.AI
                    </h1>
                    <p className="text-center text-gray-400 mt-2">Seu assistente financeiro inteligente</p>
                </header>
                <form onSubmit={handleLogin} className="bg-gray-800 p-6 rounded-2xl shadow-lg space-y-4">
                    <div>
                        <label htmlFor="username" className="block text-sm font-medium text-gray-400 mb-1">Nome</label>
                        <input
                            id="username"
                            type="text"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            required
                        />
                    </div>
                    <div>
                        <label htmlFor="password"className="block text-sm font-medium text-gray-400 mb-1">Senha</label>
                        <input
                            id="password"
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            required
                        />
                    </div>
                    {error && <p className="text-red-400 text-sm text-center">{error}</p>}
                    <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg transition-colors">
                        Entrar
                    </button>
                </form>
            </div>
        </div>
    );
};


// --- HELPER COMPONENTS (defined outside to prevent re-renders) ---

interface ConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
}
const ConfirmationModal: React.FC<ConfirmationModalProps> = ({ isOpen, onClose, onConfirm, title, message }) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4 transition-opacity" onClick={onClose}>
            <div className="bg-gray-800 rounded-2xl shadow-xl p-6 w-full max-w-sm" onClick={(e) => e.stopPropagation()}>
                <h3 className="text-lg font-bold text-gray-100">{title}</h3>
                <p className="text-sm text-gray-400 mt-2 mb-6">{message}</p>
                <div className="flex justify-end space-x-3">
                    <button onClick={onClose} className="px-4 py-2 rounded-lg bg-gray-600 hover:bg-gray-500 text-white font-semibold transition-colors">
                        Cancelar
                    </button>
                    <button onClick={onConfirm} className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold transition-colors">
                        Sim, Apagar
                    </button>
                </div>
            </div>
        </div>
    );
};

interface TotalPatrimonyCardProps {
  transactions: Transaction[];
  assets: Asset[];
}
const TotalPatrimonyCard: React.FC<TotalPatrimonyCardProps> = ({ transactions, assets }) => {
  const totalPatrimony = useMemo(() => {
    const totalAssets = assets.reduce((sum, asset) => sum + asset.amount, 0);
    const transactionBalance = transactions.reduce((bal, t) => {
        return bal + (t.type === TransactionType.INCOME ? t.amount : -t.amount);
    }, 0);
    return totalAssets + transactionBalance;
  }, [transactions, assets]);

  return (
    <div className="bg-gray-800 p-4 sm:p-6 rounded-2xl shadow-lg">
      <h2 className="text-sm font-medium text-gray-400 mb-2">Patrimônio Total</h2>
      <div className="flex justify-between items-center">
        <span className="text-3xl sm:text-4xl font-bold tracking-tight text-teal-400">
          {totalPatrimony.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
        </span>
      </div>
    </div>
  );
};

interface SummaryCardProps {
  transactions: Transaction[];
}
const SummaryCard: React.FC<SummaryCardProps> = ({ transactions }) => {
  const { income, expenses, balance } = useMemo(() => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    const monthlyTransactions = transactions.filter(t => {
        const transactionDate = t.date;
        return transactionDate.getMonth() === currentMonth && transactionDate.getFullYear() === currentYear;
    });

    let income = 0;
    let expenses = 0;
    monthlyTransactions.forEach(t => {
      if (t.type === TransactionType.INCOME) {
        income += t.amount;
      } else {
        expenses += t.amount;
      }
    });
    return { income, expenses, balance: income - expenses };
  }, [transactions]);

  return (
    <div className="bg-gray-800 p-4 sm:p-6 rounded-2xl shadow-lg mt-6">
      <h2 className="text-sm font-medium text-gray-400 mb-4">Balanço do Mês</h2>
      <div className="flex justify-between items-center mb-6">
        <span className="text-3xl sm:text-4xl font-bold tracking-tight">
          {balance.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
        </span>
      </div>
      <div className="flex space-x-4 text-center">
        <div className="flex-1">
          <p className="text-xs text-green-400 uppercase tracking-wider">Receitas</p>
          <p className="text-lg font-semibold text-green-400">
            {income.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
          </p>
        </div>
        <div className="w-px bg-gray-600"></div>
        <div className="flex-1">
          <p className="text-xs text-red-400 uppercase tracking-wider">Despesas</p>
          <p className="text-lg font-semibold text-red-400">
            {expenses.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
          </p>
        </div>
      </div>
    </div>
  );
};

const assetTypeLabels: Record<AssetType, string> = {
  CASH: 'Dinheiro em Mãos',
  BANK: 'Conta Bancária',
  INVESTMENT: 'Investimento',
};

interface AssetManagerProps {
    assets: Asset[];
    onAddAsset: (data: Omit<Asset, 'id'>) => void;
    onRequestDeleteAsset: (id: string) => void;
}
const AssetManager: React.FC<AssetManagerProps> = ({ assets, onAddAsset, onRequestDeleteAsset }) => {
    const [isFormVisible, setIsFormVisible] = useState(false);
    const [name, setName] = useState('');
    const [amount, setAmount] = useState('');
    const [type, setType] = useState<AssetType>('BANK');

    const totalAssets = useMemo(() => assets.reduce((sum, asset) => sum + asset.amount, 0), [assets]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const numericAmount = parseFloat(amount.replace(',', '.'));
        if (name.trim() && !isNaN(numericAmount) && numericAmount >= 0) {
            onAddAsset({ name, amount: numericAmount, type });
            setName('');
            setAmount('');
            setType('BANK');
            setIsFormVisible(false);
        }
    };

    return (
        <div className="bg-gray-800 p-4 sm:p-6 rounded-2xl shadow-lg mt-6">
            <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-semibold">Meus Bens</h2>
                <span className="text-xl font-bold text-gray-300">
                    {totalAssets.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                </span>
            </div>
            
            <ul className="space-y-3 mb-4">
                {assets.map(asset => (
                    <li key={asset.id} className="flex items-center justify-between bg-gray-700/50 p-3 rounded-lg group">
                        <div className="flex items-center space-x-3">
                            <div className="p-2 rounded-full bg-gray-600 text-teal-400">
                                <AssetTypeIcon type={asset.type} className="w-5 h-5" />
                            </div>
                            <div>
                                <p className="font-medium">{asset.name}</p>
                                <p className="text-xs text-gray-400">{assetTypeLabels[asset.type]}</p>
                            </div>
                        </div>
                        <div className="flex items-center space-x-3">
                            <p className="font-semibold text-gray-200">
                                {asset.amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                            </p>
                            <button onClick={() => onRequestDeleteAsset(asset.id)} className="text-gray-500 hover:text-red-400 transition-all opacity-0 group-hover:opacity-100">
                                <TrashIcon className="w-5 h-5" />
                            </button>
                        </div>
                    </li>
                ))}
            </ul>
            
            {isFormVisible ? (
                <form onSubmit={handleSubmit} className="space-y-4 pt-4 border-t border-gray-700">
                    <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Nome (ex: Nubank, Carteira)"
                        className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        required
                    />
                    <div className="flex space-x-2">
                        <input
                            type="text"
                            inputMode="decimal"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            placeholder="Valor (R$)"
                            className="w-1/2 bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            required
                        />
                        <select
                            value={type}
                            onChange={(e) => setType(e.target.value as AssetType)}
                            className="w-1/2 bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                            <option value="BANK">Conta Bancária</option>
                            <option value="INVESTMENT">Investimento</option>
                            <option value="CASH">Dinheiro em Mãos</option>
                        </select>
                    </div>
                    <div className="flex justify-end space-x-2">
                        <button type="button" onClick={() => setIsFormVisible(false)} className="bg-gray-600 hover:bg-gray-500 text-white font-bold py-2 px-4 rounded-lg transition-colors">
                            Cancelar
                        </button>
                        <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg transition-colors">
                            Salvar Bem
                        </button>
                    </div>
                </form>
            ) : (
                <button onClick={() => setIsFormVisible(true)} className="w-full text-center bg-blue-600/20 hover:bg-blue-600/40 text-blue-300 font-semibold py-2 px-4 rounded-lg transition-colors">
                    Adicionar Bem
                </button>
            )}
        </div>
    );
};


interface TransactionListProps {
  transactions: Transaction[];
  onRequestDeleteTransaction: (id: string) => void;
}
const TransactionList: React.FC<TransactionListProps> = ({ transactions, onRequestDeleteTransaction }) => {
    const groupedTransactions = useMemo(() => {
        const groups: { [key: string]: Transaction[] } = {};
        const sorted = [...transactions].sort((a, b) => b.date.getTime() - a.date.getTime());

        sorted.forEach(t => {
            const monthYear = t.date.toLocaleString('pt-BR', { month: 'long', year: 'numeric' });
            const key = monthYear.charAt(0).toUpperCase() + monthYear.slice(1);
            if (!groups[key]) {
                groups[key] = [];
            }
            groups[key].push(t);
        });
        return groups;
    }, [transactions]);

    return (
        <div className="bg-gray-800 p-4 sm:p-6 rounded-2xl shadow-lg mt-6">
            <h2 className="text-lg font-semibold mb-4">Histórico de Transações</h2>
            {transactions.length === 0 ? (
                <p className="text-center text-gray-400 py-4">Nenhuma transação registrada ainda.</p>
            ) : (
                <div className="space-y-6">
                    {Object.entries(groupedTransactions).map(([monthYear, monthTransactions]) => (
                        <div key={monthYear}>
                            <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3 px-1">{monthYear}</h3>
                            <ul className="space-y-4">
                                {monthTransactions.map(t => (
                                    <li key={t.id} className="flex items-center justify-between group">
                                        <div className="flex items-center space-x-4">
                                            <div className={`p-2 rounded-full bg-gray-700 ${t.type === TransactionType.INCOME ? 'text-green-400' : 'text-yellow-400'}`}>
                                                <CategoryIcon category={t.category} className="w-5 h-5" />
                                            </div>
                                            <div>
                                                <p className="font-medium text-gray-200">{t.description}</p>
                                                <p className="text-xs text-gray-400">{t.date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })}</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center space-x-2">
                                            <p className={`font-semibold ${t.type === TransactionType.INCOME ? 'text-green-400' : 'text-red-400'}`}>
                                                {t.type === TransactionType.INCOME ? '+' : '-'} {t.amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                            </p>
                                            <button onClick={() => onRequestDeleteTransaction(t.id)} className="text-gray-600 hover:text-red-500 transition-all opacity-0 group-hover:opacity-100">
                                                <TrashIcon className="w-5 h-5" />
                                            </button>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};


interface PlannerProps {
    transactions: Transaction[];
}
const Planner: React.FC<PlannerProps> = ({ transactions }) => {
    const [inquiry, setInquiry] = useState('');
    const [advice, setAdvice] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleGetAdvice = async () => {
        if (!inquiry.trim()) return;
        setIsLoading(true);
        setAdvice('');
        const result = await getFinancialAdvice(transactions, inquiry);
        setAdvice(result);
        setIsLoading(false);
    };
    
    return (
        <div className="bg-gray-800 p-4 sm:p-6 rounded-2xl shadow-lg mt-6">
            <h2 className="text-lg font-semibold mb-4">Planejador Financeiro IA</h2>
            <p className="text-sm text-gray-400 mb-4">Posso comprar algo? Pergunte à IA.</p>
            <div className="flex space-x-2">
                <input
                    type="text"
                    value={inquiry}
                    onChange={(e) => setInquiry(e.target.value)}
                    placeholder="Ex: posso comprar um celular novo de R$3000?"
                    className="flex-grow bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    disabled={isLoading}
                />
                <button
                    onClick={handleGetAdvice}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-bold p-3 rounded-lg flex items-center justify-center transition-colors disabled:bg-blue-800 disabled:cursor-not-allowed"
                    disabled={isLoading || !inquiry}
                >
                    {isLoading ? <LoadingSpinner /> : <PaperAirplaneIcon className="w-5 h-5" />}
                </button>
            </div>
            {advice && (
                <div className="mt-4 p-4 bg-gray-700/50 rounded-lg whitespace-pre-wrap text-gray-300">
                    <p>{advice}</p>
                </div>
            )}
        </div>
    );
};

interface TransactionFormProps {
    onAddTransaction: (data: ParsedTransaction) => void;
    isLoading: boolean;
    error: string | null;
}
const TransactionForm: React.FC<TransactionFormProps> = ({ onAddTransaction, isLoading, error }) => {
    const [text, setText] = useState('');
    const [isRecording, setIsRecording] = useState(false);
    const recognitionRef = useRef<SpeechRecognition | null>(null);

    const handleTextSubmit = async () => {
        if (!text.trim()) return;
        const parsedData = await processTransaction(text);
        if(parsedData) {
            onAddTransaction(parsedData);
            setText('');
        }
    };
    
    const handleAudioInput = () => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            alert('Seu navegador não suporta a API de reconhecimento de voz.');
            return;
        }

        if (isRecording) {
            recognitionRef.current?.stop();
            setIsRecording(false);
            return;
        }

        const recognition = new SpeechRecognition();
        recognitionRef.current = recognition;
        recognition.lang = 'pt-BR';
        recognition.continuous = false;
        recognition.interimResults = false;

        recognition.onstart = () => setIsRecording(true);
        recognition.onend = () => setIsRecording(false);
        recognition.onerror = (event) => {
            console.error('Speech recognition error:', event.error);
            setIsRecording(false);
        };
        recognition.onresult = async (event) => {
            const speechToText = event.results[0][0].transcript;
            const parsedData = await processTransaction(speechToText);
            if (parsedData) {
                onAddTransaction(parsedData);
            }
        };
        recognition.start();
    };

    return (
        <div className="bg-gray-800 p-4 sm:p-6 rounded-2xl shadow-lg mt-6">
            <h2 className="text-lg font-semibold mb-4">Adicionar Transação</h2>
            <div className="flex space-x-2">
                 <input
                    type="text"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Ex: gastei R$50 com almoço"
                    className="flex-grow bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    disabled={isLoading}
                    onKeyDown={(e) => { if(e.key === 'Enter') handleTextSubmit() }}
                />
                <button
                    onClick={handleAudioInput}
                    className="bg-gray-700 hover:bg-gray-600 text-white font-bold p-3 rounded-lg flex items-center justify-center transition-colors"
                >
                    <MicrophoneIcon isRecording={isRecording} />
                </button>
                <button
                    onClick={handleTextSubmit}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-bold p-3 rounded-lg flex items-center justify-center transition-colors disabled:bg-blue-800 disabled:cursor-not-allowed"
                    disabled={isLoading || !text}
                >
                   {isLoading ? <LoadingSpinner /> : <PlusIcon />}
                </button>
            </div>
            {error && <p className="text-red-400 text-sm mt-2">{error}</p>}
        </div>
    );
};


// --- MAIN APP COMPONENT ---

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    try {
        const saved = localStorage.getItem('transactions');
        if (saved) {
            // Fix: Explicitly type parsed data as `any` to work around potential type-narrowing issues with `JSON.parse` in some environments. The `Array.isArray` check provides runtime safety.
            const parsed: any = JSON.parse(saved);
            // Revive date objects from ISO strings
            if (Array.isArray(parsed)) {
                return parsed.map((t: Omit<Transaction, 'date'> & { date: string }) => ({
                    ...t,
                    date: new Date(t.date),
                }));
            }
        }
    } catch (error) {
        console.error("Failed to load transactions from localStorage:", error);
    }
    return []; // Start with an empty array if nothing is saved or on error
  });
  
  const [assets, setAssets] = useState<Asset[]>(() => {
    try {
        const saved = localStorage.getItem('assets');
        if (saved) {
            const parsed = JSON.parse(saved);
            // Fix: Added an Array.isArray check to safely parse assets from localStorage, preventing potential runtime errors if the data is not an array.
            if (Array.isArray(parsed)) {
                return parsed;
            }
        }
    } catch (error) {
        console.error("Failed to load assets from localStorage:", error);
    }
    return [];
  });

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [itemToDelete, setItemToDelete] = useState<{ id: string; type: 'transaction' | 'asset' } | null>(null);


  // Persist transactions to localStorage whenever they change
  useEffect(() => {
    try {
        localStorage.setItem('transactions', JSON.stringify(transactions));
    } catch (error) {
        console.error("Failed to save transactions to localStorage:", error);
    }
  }, [transactions]);
  
  // Persist assets to localStorage whenever they change
  useEffect(() => {
    try {
        localStorage.setItem('assets', JSON.stringify(assets));
    } catch (error) {
        console.error("Failed to save assets to localStorage:", error);
    }
  }, [assets]);

  const handleAddTransaction = useCallback((data: ParsedTransaction) => {
      setIsLoading(true);
      setError(null);
      try {
        const newTransaction: Transaction = {
            ...data,
            id: new Date().toISOString() + Math.random(),
            date: new Date(),
        };
        setTransactions(prev => [newTransaction, ...prev]);
      } catch (e) {
          setError("Não foi possível adicionar a transação. Verifique os dados.");
      } finally {
          setIsLoading(false);
      }
  }, []);
  
  const handleRequestDeleteTransaction = useCallback((id: string) => {
    setItemToDelete({ id, type: 'transaction' });
  }, []);

  const handleAddAsset = useCallback((data: Omit<Asset, 'id'>) => {
    const newAsset: Asset = {
        ...data,
        id: new Date().toISOString() + Math.random(),
    };
    setAssets(prev => [...prev, newAsset]);
  }, []);

  const handleRequestDeleteAsset = useCallback((id: string) => {
    setItemToDelete({ id, type: 'asset' });
  }, []);
  
  const handleConfirmDeletion = () => {
    if (!itemToDelete) return;
    if (itemToDelete.type === 'transaction') {
      setTransactions(prev => prev.filter(t => t.id !== itemToDelete.id));
    } else {
      setAssets(prev => prev.filter(a => a.id !== itemToDelete.id));
    }
    setItemToDelete(null);
  };
  
  const handleCancelDeletion = () => {
    setItemToDelete(null);
  };
  
  if (!isAuthenticated) {
    return <Login onLogin={() => setIsAuthenticated(true)} />;
  }


  return (
    <div className="min-h-screen bg-gray-900 text-gray-200 font-sans p-4 sm:p-6">
      <div className="max-w-2xl mx-auto">
        <header className="mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold text-center text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-teal-400">
            NOCONTROLE.AI
          </h1>
          <p className="text-center text-gray-400 mt-2">Seu assistente financeiro inteligente</p>
        </header>

        <main>
          <TotalPatrimonyCard transactions={transactions} assets={assets} />
          <SummaryCard transactions={transactions} />
          <AssetManager assets={assets} onAddAsset={handleAddAsset} onRequestDeleteAsset={handleRequestDeleteAsset} />
          <TransactionForm onAddTransaction={handleAddTransaction} isLoading={isLoading} error={error} />
          <Planner transactions={transactions} />
          <TransactionList transactions={transactions} onRequestDeleteTransaction={handleRequestDeleteTransaction} />
        </main>
        
        <ConfirmationModal
            isOpen={!!itemToDelete}
            onClose={handleCancelDeletion}
            onConfirm={handleConfirmDeletion}
            title="Confirmar Exclusão"
            message="Você tem certeza que deseja apagar este item? Esta ação não pode ser desfeita."
        />

        <footer className="text-center text-xs text-gray-600 mt-12">
            <p>Powered by Gemini AI</p>
        </footer>
      </div>
    </div>
  );
}

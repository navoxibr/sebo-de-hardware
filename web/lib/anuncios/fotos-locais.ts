const DATABASE = "sebo-anuncio-fotos-v1";
const ARQUIVOS = "arquivos";

function abrirBanco(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("Este navegador não permite guardar as fotos do rascunho."));
      return;
    }
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(ARQUIVOS);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Não foi possível abrir o rascunho."));
  });
}

async function executar<T>(modo: IDBTransactionMode, acao: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const banco = await abrirBanco();
  try {
    return await new Promise<T>((resolve, reject) => {
      const request = acao(banco.transaction(ARQUIVOS, modo).objectStore(ARQUIVOS));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error("Não foi possível guardar as fotos."));
    });
  } finally {
    banco.close();
  }
}

export function salvarFotoLocal(id: string, arquivo: File): Promise<IDBValidKey> {
  return executar("readwrite", (store) => store.put(arquivo, id));
}

export function lerFotoLocal(id: string): Promise<File | undefined> {
  return executar("readonly", (store) => store.get(id));
}

export function removerFotoLocal(id: string): Promise<undefined> {
  return executar("readwrite", (store) => store.delete(id));
}

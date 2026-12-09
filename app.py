from flask import Flask, render_template, jsonify, request
import sqlite3
import json

app = Flask(__name__)

def init_db():
    conn = sqlite3.connect('banco.db')
    cursor = conn.cursor()
    
    # 1. Tabela de Produtos
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS produtos (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nome TEXT NOT NULL, categoria TEXT NOT NULL, preco REAL NOT NULL,
            tamanhos TEXT NOT NULL, cores TEXT, obs TEXT, imagem_url TEXT
        )
    ''')
    
    # 2. Tabela de Usuários (Agora com CPF e Endereço)
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS usuarios (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nome TEXT NOT NULL,
            cpf TEXT NOT NULL,
            endereco TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            senha TEXT NOT NULL
        )
    ''')

    # 3. Tabela de Pedidos
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS pedidos (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            usuario_id INTEGER, itens TEXT NOT NULL, total REAL NOT NULL,
            data TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(usuario_id) REFERENCES usuarios(id)
        )
    ''')
    
    conn.commit()
    
    # Inserir produtos iniciais
    cursor.execute('SELECT COUNT(*) FROM produtos')
    if cursor.fetchone()[0] == 0:
        produtos_iniciais = [
            ("Camiseta Boxy Estampada", "Camisas", 130.00, '["P","M","G","GG"]', '[]', "Modelagem boxy com estampa frontal.", "https://static.bershka.net/assets/public/85ea/f474/17a34db2883b/d28eab0a7a20/02714443401-p/02714443401-p.jpg?ts=1785491587674&w=850&f=auto"),
            ("Camisa Lisa", "Camisas", 100.00, '["P","M","G","GG"]', '[{"name": "Branca", "hex": "#f5f5f5"}]', "Camisa lisa de modelagem regular.", "https://static.bershka.net/assets/public/327f/d465/ba6544c68d17/5c8279f7a662/00069154250-p/00069154250-p.jpg?ts=1764666002326&w=850&f=auto"),
            ("Camisa Canelada", "Camisas", 120.00, '["P","M","G","GG"]', '[{"name": "Preta", "hex": "#111111"}]', "Camisa canelada de caimento justo.", "https://static.bershka.net/assets/public/6c4a/dde3/49cd46ef823a/0b352ba34c70/02481538250-p/02481538250-p.jpg?ts=1785940206847&w=850&f=auto"),
            ("Calça Sweatshirt Cinza", "Calças", 190.00, '["P","M","G","GG"]', '[]', "Calça sweatshirt cinza.", "https://acdn-us.mitiendanube.com/stores/005/437/263/products/img_0185-2-4061c41e54d9bf71e417603304252029-640-0.webp"),
            ("Calça Sweatshirt Preta", "Calças", 190.00, '["P","M","G","GG"]', '[]', "Calça sweatshirt preta.", "https://acdn-us.mitiendanube.com/stores/005/437/263/products/img_3301-3301b4ab7b97289bfe17642829403957-640-0.webp"),
            ("Calça Jeans Baggy", "Calças", 220.00, '["38","40","42","44","46"]', '[{"name": "Azul", "hex": "#3a5a8a"}]', "Jeans baggy com caimento amplo.", "https://static.bershka.net/assets/public/1c17/31cb/df1242af873d/c986019f5106/02982054800-p/02982054800-p.jpg?ts=1783591619734&w=850&f=auto"),
            ("Moletom Double Zip Camuflado", "Moletons", 250.00, '["P","M","G","GG","XG"]', '[{"name": "Camuflado", "hex": "#5a6b4a"}]', "Moletom camuflado com capuz.", "https://www.starterpack.com.br/cdn/shop/files/conj_camu_1.jpg?v=1780602857&width=1600"),
            ("Moletom Double Zip Preto", "Moletons", 250.00, '["P","M","G","GG","XG"]', '[{"name": "Preto", "hex": "#111111"}]', "Moletom preto com capuz.", "https://www.starterpack.com.br/cdn/shop/files/conj_preto5_78735bd3-5802-4fb2-8ab7-f0fdedf206b1.jpg?v=1780602760&width=1600"),
            ("Moletom Double Zip Cinza", "Moletons", 250.00, '["P","M","G","GG","XG"]', '[{"name": "Cinza", "hex": "#8a8a8a"}]', "Moletom cinza com capuz.", "https://www.starterpack.com.br/cdn/shop/files/details_casaco_cinza_3.jpg?v=1780603845&width=1600"),
            ("Moletom de Zíper", "Moletons", 240.00, '["P","M","G","GG","XG"]', '[]', "Moletom com zíper frontal.", "")
        ]
        cursor.executemany('INSERT INTO produtos (nome, categoria, preco, tamanhos, cores, obs, imagem_url) VALUES (?, ?, ?, ?, ?, ?, ?)', produtos_iniciais)
        conn.commit()
    conn.close()

@app.route('/')
def home():
    return render_template('index.html')

@app.route('/api/produtos', methods=['GET'])
def get_produtos():
    conn = sqlite3.connect('banco.db')
    conn.row_factory = sqlite3.Row 
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM produtos')
    produtos_db = cursor.fetchall()
    conn.close()
    return jsonify([{
        "id": p["id"], "name": p["nome"], "cat": p["categoria"], "price": p["preco"],
        "sizes": json.loads(p["tamanhos"]), "colors": json.loads(p["cores"]) if p["cores"] else [],
        "obs": p["obs"], "images": [p["imagem_url"]] if p["imagem_url"] else []
    } for p in produtos_db])

@app.route('/api/finalizar_pedido', methods=['POST'])
def finalizar_pedido():
    dados = request.json
    nome = dados.get('nome')
    cpf = dados.get('cpf')
    endereco = dados.get('endereco')
    email = dados.get('email')
    senha = dados.get('senha')
    carrinho = dados.get('carrinho')
    total = dados.get('total')

    if not all([nome, cpf, endereco, email, senha, carrinho]):
        return jsonify({"erro": "Dados incompletos"}), 400

    conn = sqlite3.connect('banco.db')
    cursor = conn.cursor()

    try:
        cursor.execute('SELECT id FROM usuarios WHERE email = ?', (email,))
        usuario = cursor.fetchone()
        
        if usuario:
            usuario_id = usuario[0]
        else:
            cursor.execute('INSERT INTO usuarios (nome, cpf, endereco, email, senha) VALUES (?, ?, ?, ?, ?)', 
                           (nome, cpf, endereco, email, senha))
            usuario_id = cursor.lastrowid

        cursor.execute('INSERT INTO pedidos (usuario_id, itens, total) VALUES (?, ?, ?)', 
                       (usuario_id, json.dumps(carrinho), total))
        conn.commit()
        return jsonify({"sucesso": True, "pedido_id": cursor.lastrowid})
    except Exception as e:
        return jsonify({"erro": str(e)}), 500
    finally:
        conn.close()

if __name__ == '__main__':
    init_db()
    print("Servidor rodando em http://127.0.0.1:5000")
    app.run(debug=True, port=5000)
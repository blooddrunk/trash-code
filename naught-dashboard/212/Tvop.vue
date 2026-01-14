<!--
CLID-0000NY
from transformers import AutoTokenizer, AutoModel
import torch
import numpy as np

# 加载BERT模型和分词器
tokenizer = AutoTokenizer.from_pretrained("bert-base-chinese")
model = AutoModel.from_pretrained("bert-base-chinese")

# 定义计算相似度的函数
def calc_similarity(s1, s2):
    # 对句子进行分词，并添加特殊标记
    input1 = tokenizer(s1, return_tensors='pt', padding=True, truncation=True,max_length=2048)
    print(input1)
    input2 = tokenizer(s2, return_tensors='pt', padding=True, truncation=True, max_length=2048)
    print(input2)
    # 将输入传递给BERT模型，并获取输出
    with torch.no_grad():
        outputs = model(**input1)
        embeddings1 = outputs.last_hidden_state[:, 0, :].cpu().numpy()
    with torch.no_grad():
        outputs = model(**input2)
        embeddings2 = outputs.last_hidden_state[:, 0, :].cpu().numpy()
    # 计算余弦相似度，并返回结果
    print(embeddings1[0])
    print(embeddings2[0])
    sim = np.dot(embeddings1[0], embeddings2[0]) / (np.linalg.norm(embeddings1[0]) * np.linalg.norm(embeddings2[0]))
    return sim
# 测试函数
text1 = "野生动物大营救第2季"
text2 = "《这是什么》第二十四集：皮肤"
similarity = calc_similarity(text1, text2)
print(f"相似度：{similarity:.4f}")
-->

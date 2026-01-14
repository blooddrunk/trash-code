<!--
CLID-0000MA
    /**
     *
     */
    public void saveObjToSet(String key, Set<String> set);

    /**
     *
     * @param key
     * @param value
     */
    //public void saveStringValue(String key,String value);

    /**
     *
     * @param key
     * @return
     */
    //public String getStringValue(String key);
    /**
     *
     * @param pattern
     * @return
     */
    public Set<Serializable> getKeys(String pattern);


    /**
     *
     * @param pattern
     * @return
     */
    public Set<String> getStringKeys(String pattern);

    /**
     *
     * @param key
     * @param value
     */
    public long saveLockToRedis(String key);

    /**
     *
     * @param key
     * @return
     */
    public String getLockValue(String key);

    /**
     * 通过cas操作改写key值
     * @param key
     * @param expectValue
     * @param newValue
     * @return
     */
    boolean compareAndSwap(String key, Long expectValue, Long newValue);

    /**
     *
     * @param handlerPullOrder
     * @param i
     * @return
     */
    public long incrementAtomic(String handlerPullOrder, int i);

    /**
     *
     * @param key
     * @param value
     * @return
     */
    public long incrementAtomic(String key, long value);

    /**
     * 键是否过期
     * @param key
     * @param unit
     * @return
     */
    public boolean isExpire(String key, TimeUnit unit);

    /**
     * @param key
     * @return
     */
    public boolean lock(String key);

    /**
     * @param key
     */
    public void releaseLock(String key);
}


package com.cmcc.cache.redis.service.impl;

import com.alibaba.fastjson.JSONObject;
import com.cmcc.cache.redis.IRedisCacheService;
import org.springframework.dao.DataAccessException;
import org.springframework.data.redis.connection.RedisConnection;
import org.springframework.data.redis.core.ConvertingCursor;
import org.springframework.data.redis.core.Cursor;
import org.springframework.data.redis.core.RedisCallback;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.data.redis.core.ScanOptions;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ValueOperations;
import org.springframework.data.redis.serializer.RedisSerializer;


import java.io.Serializable;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.concurrent.TimeUnit;
import java.util.stream.Collectors;

/**
 * jedis缓存实现类
 */
public class RedisCacheServiceImpl implements IRedisCacheService {
    public static final String LOCK_PREFIX = "redis_lock";
    public static final int LOCK_EXPIRE = 30000; // ms
    private RedisTemplate<Serializable, Serializable> redisTemplate;

    private StringRedisTemplate strRedisTemplate;


    public void setStrRedisTemplate(StringRedisTemplate strRedisTemplate) {
        this.strRedisTemplate = strRedisTemplate;
    }

    @Override
    public Cursor scan(ScanOptions options) {

        RedisSerializer<String> redisSerializer = (RedisSerializer<String>) redisTemplate.getKeySerializer();
        return redisTemplate.executeWithStickyConnection(redisConnection -> new ConvertingCursor<>(redisConnection.scan(options), redisSerializer::deserialize));
    }

    @Override
    public List<String> getRedisKeys(String pattern) {
        Set<Serializable> keysSet = redisTemplate.keys(pattern);
        // 将 Serializable 集合转换为 String 集合
        List<String> keysList = keysSet.stream()
                .map(key -> key.toString())
                .collect(Collectors.toList());

        return keysList;
    }


    @Override
    public Object getObject(final String key) {
        return redisTemplate.opsForValue().get(key);
    }

    @Override
    public String getObjectForString(final String key) {
        return strRedisTemplate.opsForValue().get(key);
    }

    @Override
    public int removeObject(final String key) {
        delete(key);
        return 1;
    }

    @Override
    public int saveObject(final String key, final Serializable object) {
        redisTemplate.opsForValue().set(key, object);
        return 1;
    }

    @Override
    public Map<String, String> getRedisMap(final String key) {

        return redisTemplate.execute(new RedisCallback<Map<String, String>>() {

            @Override
            public Map<String, String> doInRedis(RedisConnection connection)
                    throws DataAccessException {

                @SuppressWarnings("unchecked")
                RedisSerializer<String> keySerializer = (RedisSerializer<String>) redisTemplate
                        .getKeySerializer();

                Map<byte[], byte[]> map = connection.hGetAll(keySerializer.serialize(key));

                Map<String, String> result = new HashMap<String, String>(map.size());

                for (Map.Entry<byte[], byte[]> entry : map.entrySet()) {

                    result.put(
                            (String) redisTemplate.getHashKeySerializer()
                                    .deserialize(entry.getKey()),
                            (String) redisTemplate.getHashValueSerializer()
                                    .deserialize(entry.getValue()));
                }

                return result;
            }

        });
    }

    @Override
    public Object getRedisMapValue(final String key, final String mapKey) {
        return redisTemplate.opsForHash().get(key,mapKey);
    }


    @Override
    public void saveRedisMap(final String key, Map<String, String> map) {
        redisTemplate.opsForHash().putAll(key, map);
    }

    @Override
    public void multiSet(Map<String, String> map) {
        strRedisTemplate.opsForValue().multiSet(map);
    }

    @Override
    public void saveRedisObjectMap(String key, Map<String, Serializable> map) {
        redisTemplate.opsForHash().putAll(key,map);
    }

    @Override
    public void saveRedisMap(final String key, final String fieid, final String value) {
        redisTemplate.opsForHash().put(key, fieid, value);
    }

    /* @Override
    public void saveStringList(String key, List<String> list) {
    
        stringRedisTemplate.opsForList().rightPushAll(key, list);
    
    }*/

    /* @Override
    public List<String> getStringList(String key) {
    
        return stringRedisTemplate.opsForList().range(key, 0, -1);
    }*/

    @Override
    public void removeRedisList(String key) {
        redisTemplate.delete(key);
    }

    @Override
    public void saveObjectList(String key, List<? extends Serializable> list) {

        redisTemplate.opsForList().rightPushAll(key, list.toArray(new Serializable[0]));

    }

    @Override
    public List<? extends Serializable> getObjectList(String key) {

        return redisTemplate.opsForList().range(key, 0, -1);
    }

    /**
     * @param redisTemplate the redisTemplate to set
     */
    public void setRedisTemplate(RedisTemplate<Serializable, Serializable> redisTemplate) {
        this.redisTemplate = redisTemplate;
    }

    /**
     * //@param stringRedisTemplate the stringRedisTemplate to set
     */
    /*public void setStringRedisTemplate(StringRedisTemplate stringRedisTemplate) {
        this.stringRedisTemplate = stringRedisTemplate;
    }*/

    @Override
    public boolean saveWithExpireTime(String key, Serializable object, long timeout,
                                      TimeUnit unit) {

        redisTemplate.opsForValue().set(key, object, timeout, unit);
        return true;
    }

    @Override
    public void saveObjectForString(String key, String value) {
        ValueOperations<String, String> ops = strRedisTemplate.opsForValue();
        ops.set(key, value);
    }

    /**
     * 保存list
     * 
     * @param key
     * @param list
     */
    @Override
    public void saveRedisList(String key, List<? extends Serializable> list) {
        List<String> strings = new ArrayList<String>();
        for (Object object : list) {
            strings.add(JSONObject.toJSONString(object));
        }
        redisTemplate.opsForList().rightPushAll(key, strings.toArray(new Serializable[0]));
    }

    /**
     * 获取list
     * 
     * @param key
     * @return List<String>
     */
    @Override
    public List<String> getRedisList(String key) {
        List<Serializable> list = redisTemplate.opsForList().range(key, 0, -1);
        List<String> strings = new ArrayList<String>();
        for (Serializable serializable : list) {
            strings.add(serializable.toString());
        }
        return strings;
    }

    @Override
    public void delete(Collection<Serializable> keys) {
        redisTemplate.delete(keys);
    }

    @Override
    public Long addToSet(Serializable key, Serializable... values) {

        return redisTemplate.opsForSet().add(key, values);
    }

    @Override
    public Boolean isSetMember(Serializable key, Serializable values) {
        return redisTemplate.opsForSet().isMember(key, values);
    }

    @Override
    public Long removeFromSet(Serializable key, Serializable... values) {
        return redisTemplate.opsForSet().remove(key, values);
    }

    @Override
    public Set<Serializable> getSet(Serializable key) {

        return redisTemplate.opsForSet().members(key);
    }

    @Override
    public Object expire(Serializable key, long timeout, TimeUnit unit) {
        return redisTemplate.expire(key, timeout, unit);
    }

    @Override
    public void delete(Serializable key) {
        redisTemplate.delete(key);
    }

    @Override
    public Set<Object> hashKeys(Serializable key) {

        return redisTemplate.opsForHash().keys(key);
    }

    @Override
    public List<Object> hashVals(Serializable key) {

        return redisTemplate.opsForHash().values(key);
    }

    @Override
    public void hashPut(Serializable key, Serializable hashkey, Serializable val) {

        redisTemplate.opsForHash().put(key, hashkey, val);
    }

    @Override
    public void hashPutAll(Serializable key,
                           Map<? extends Serializable, ? extends Serializable> map) {

        redisTemplate.opsForHash().putAll(key, map);

    }

    @Override
    public void hashPutIfAbsent(Serializable key, Serializable hashKey, Serializable val) {

        redisTemplate.opsForHash().putIfAbsent(key, hashKey, val);

    }

    @Override
    public Boolean hashExistKey(Serializable key, Serializable hashkey) {
        return redisTemplate.opsForHash().hasKey(key, hashkey);
    }

    @Override
    public Object hashGet(Serializable key, Serializable hashkey) {

        return redisTemplate.opsForHash().get(key, hashkey);

    }

    @Override
    public void hashDelete(Serializable key, Serializable hashkey) {
        redisTemplate.opsForHash().delete(key, hashkey);

    }

    @Override
    public Map<Object, Object> hashEntries(Serializable key) {

        return redisTemplate.opsForHash().entries(key);
    }

    @Override
    public void hashDelete(Serializable key, Serializable... hashKeys) {
        redisTemplate.opsForHash().delete(key, (Object[]) hashKeys);

    }

    @SuppressWarnings("unchecked")
    @Override
    public <T> T get(String key, Class<T> requiredType) {

        return (T) redisTemplate.opsForValue().get(key);
    }

    @Override
    public boolean hasKey(String key) {
        return redisTemplate.hasKey(key);
    }

    @Override
    public void saveObjToSet(String key, Set<String> set) {
        for (String str : set) {
            redisTemplate.opsForSet().add(key, str);
        }
    }

    /*@Override
    public void saveStringValue(String key, String value) {
     strRedisTemplate.opsForValue().set(key, value);
    }
    
    @Override
    public String getStringValue(String key) {
     return strRedisTemplate.opsForValue().get(key);
    }*/

    @Override
    public Set<Serializable> getKeys(String pattern) {
        //     return strRedisTemplate.keys(pattern);
        return redisTemplate.keys(pattern);
    }

    @Override
    public Set<String> getStringKeys(String pattern) {
        return strRedisTemplate.keys(pattern);
    }

    /* public void saveLock(String key,String value){
     redisTemplate.opsForValue().increment(key, 1);
     
     redisTemplate.getConnectionFactory().getConnection().setNX(key.getBytes(),value.getBytes());
     redisTemplate.expire(key,5,TimeUnit.SECONDS);
    }*/

    @Override
    public long saveLockToRedis(String key) {
        return redisTemplate.opsForValue().increment(key, 1);
    }

    @Override
    public String getLockValue(String key) {
        return strRedisTemplate.opsForValue().get(key);
    }

    @Override
    public boolean compareAndSwap(String key, Long expectValue, Long newValue) {
        if (expectValue != null) {
            try {
                redisTemplate.setEnableTransactionSupport(true);
                redisTemplate.watch(key);
                Object o = redisTemplate.opsForValue().get(key);
                if (!expectValue.equals(o)) {
                    return false;
                }
                redisTemplate.multi();
                redisTemplate.opsForValue().getAndSet(key, newValue);
                List<Object> res = redisTemplate.exec();
                if (res != null && !res.isEmpty()) {
                    return true;
                }
            } finally {
                //                redisTemplate.unwatch();
                redisTemplate.setEnableTransactionSupport(false);
            }
            return false;
        } else {
            return redisTemplate.opsForValue().setIfAbsent(key, newValue);
        }
    }

    @Override
    public long incrementAtomic(String key, int value) {
        return strRedisTemplate.opsForValue().increment(key, value);
    }
    
    @Override
    public long incrementAtomic(String key, long value) {
        return strRedisTemplate.opsForValue().increment(key, value);
    }

    @Override
    public boolean isExpire(String key, TimeUnit timeUnit) {
        return strRedisTemplate.getExpire(key, timeUnit) <= 0;
    }
    
    @Override
    public boolean lock(String key) {
        String lock = LOCK_PREFIX + key;
        return (Boolean) redisTemplate.execute((RedisCallback<Boolean>) connection -> {
            long expireAt = System.currentTimeMillis() + LOCK_EXPIRE + 1;
            Boolean acquire = connection.setNX(lock.getBytes(),
                    String.valueOf(expireAt).getBytes());
            if (acquire) {
                return true;
            } else {
                byte[] value = connection.get(lock.getBytes());
                if (Objects.nonNull(value) && value.length > 0) {
                    long expireTime = Long.parseLong(new String(value));
                    if (expireTime < System.currentTimeMillis()) {
                        // 如果锁已经过期
                        byte[] oldValue = connection.getSet(lock.getBytes(), String
                                .valueOf(System.currentTimeMillis() + LOCK_EXPIRE + 1).getBytes());
                        // 防止死锁
                        return Long.parseLong(new String(oldValue)) < System.currentTimeMillis();
                    }
                }
            }
            return false;
        });
    }

    /**
     * 删除锁
     *
     * @param key
     */
    public void releaseLock(String key) {
        String lock = LOCK_PREFIX + key;
        redisTemplate.execute((RedisCallback<Long>) connection -> {
            return connection.del(lock.getBytes());
        });
    }

    public void openPipeline(){

    }
}


package com.cmcc.cache.utils;

import lombok.extern.slf4j.Slf4j;
import redis.clients.jedis.Jedis;
import redis.clients.jedis.JedisCluster;
import redis.clients.jedis.JedisPool;
import redis.clients.jedis.ScanParams;
import redis.clients.jedis.ScanResult;
import redis.clients.jedis.util.JedisClusterCRC16;


import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * @Auther:
 * @Date: 2020/5/12 18:40
 * @Description:
 */
@Slf4j
public class RedisUtil {

    public static List<String> getScan(Jedis redisService, String key) {
        List<String> list = new ArrayList<>();
        ScanParams params = new ScanParams();
        params.match(key);
        params.count(10000);
        String cursor = "0";
        while (true) {
            ScanResult scanResult = redisService.scan(cursor,params);
            List<String> elements = scanResult.getResult();
            if (elements != null && elements.size() > 0) {
                list.addAll(elements);
            }
            cursor = scanResult.getCursor();
            if ("0".equals(cursor)) {
                break;
            }
        }
        return list;
    }

    public  static List<String> getRedisKeys(JedisCluster jedisCluster, String matchKey) {
        List<String> list = new ArrayList<>();
        try {
//            Set<RedisNode> clusterNodes = jedisConnectionFactory.getClusterConfiguration().getClusterNodes();
            Map<String, JedisPool> clusterNodes = jedisCluster.getClusterNodes();
            for (Map.Entry<String, JedisPool> entry : clusterNodes.entrySet()) {
                Jedis jedis = entry.getValue().getResource();
                // 判断非从节点(因为若主从复制，从节点会跟随主节点的变化而变化)
                if (!jedis.info("replication").contains("role:slave")) {
                    List<String> keys = getScan(jedis,matchKey);
                    if (keys.size() > 0) {
                        Map<Integer, List<String>> map = new HashMap<>();
                        for (String key : keys) {
                            // cluster模式执行多key操作的时候，这些key必须在同一个slot上，不然会报:JedisDataException:
                            // CROSSSLOT Keys in request don't hash to the same slot
                            int slot = JedisClusterCRC16.getSlot(key);
                            // 按slot将key分组，相同slot的key一起提交
                            if (map.containsKey(slot)) {
                                map.get(slot).add(key);
                            } else {
                                List<String> list1 = new ArrayList();
                                list1.add(key);
                                map.put(slot, list1);
                            }
                        }
                        for (Map.Entry<Integer, List<String>> integerListEntry : map.entrySet()) {
                            // System.out.println("integerListEntry="+integerListEntry);
                            list.addAll(integerListEntry.getValue());
                        }
                    }
                }
            }
        }catch (Exception e) {
            log.error("getRedisKeys error",e.getMessage());
            e.printStackTrace();
        }
        finally {
            return list;
        }
    }
}

-->

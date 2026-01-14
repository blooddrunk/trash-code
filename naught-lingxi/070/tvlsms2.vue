<!--
CLID-0000MA
package com.cmcc.cache.configuration;

import com.cmcc.cache.redis.IRedisCacheService;
import com.cmcc.cache.redis.service.impl.RedisCacheServiceImpl;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.SpringBootConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.core.env.Environment;
import org.springframework.data.redis.connection.RedisClusterConfiguration;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.data.redis.connection.jedis.JedisConnectionFactory;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.serializer.RedisSerializer;
import org.springframework.data.redis.serializer.StringRedisSerializer;
import redis.clients.jedis.HostAndPort;
import redis.clients.jedis.JedisCluster;
import redis.clients.jedis.JedisPoolConfig;

import java.util.HashSet;
import java.util.List;
import java.util.Set;


/**
 * @Auther:
 * @Date: 2020/3/18 09:44
 * @Description:
 */
@SpringBootConfiguration
public class CacheConfiguration {
    @Autowired
    private Environment env;
    @Autowired
    private RedisConfigurationProperties clusterProperties;

    @Bean
    public RedisClusterConfiguration getClusterConfig(){
        RedisClusterConfiguration rcc = new RedisClusterConfiguration(clusterProperties.getNodes());
        rcc.setMaxRedirects(clusterProperties.getMaxRedirects().intValue());
        return rcc;
    }

    @Bean
    public JedisConnectionFactory getConnectionFactory(RedisClusterConfiguration cluster){
        JedisPoolConfig config = new JedisPoolConfig();
        config.setMaxTotal(env.getProperty("redis.maxTotal", Integer.class, 5000));
        config.setMinIdle(env.getProperty("redis.maxIdel", Integer.class, 2000));
        config.setMinEvictableIdleTimeMillis(
                env.getProperty("redis.minEvictableIdleTimeMillis", Integer.class, 1500000));

        JedisConnectionFactory result = new JedisConnectionFactory(cluster,config);
        result.setPassword(env.getProperty("spring.redis.password"));
        return result;
    }

//    @Bean
//    public RedisConnectionFactory redisConnectionFactory(JedisPoolConfig jedisPoolConfig) {
//        //单机版jedis
//        RedisStandaloneConfiguration redisStandaloneConfiguration =
//                new RedisStandaloneConfiguration();
//        //设置redis服务器的host或者ip地址
//        redisStandaloneConfiguration.setHostName(env.getProperty("spring.redis.host"));
//        //设置默认使用的数据库
//        redisStandaloneConfiguration.setDatabase(0);
//        //设置密码
//        redisStandaloneConfiguration.setPassword(RedisPassword.of(env.getProperty("spring.redis.password")));
//        //设置redis的服务的端口号
//        redisStandaloneConfiguration.setPort(Integer.parseInt(env.getProperty("spring.redis.port")));
//        JedisClientConfiguration.JedisPoolingClientConfigurationBuilder jpcb =
//                (JedisClientConfiguration.JedisPoolingClientConfigurationBuilder) JedisClientConfiguration.builder();
//        jpcb.poolConfig(jedisPoolConfig);
//        //通过构造器来构造jedis客户端配置
//        JedisClientConfiguration jedisClientConfiguration = jpcb.build();
//        //单机配置 + 客户端配置 = jedis连接工厂
//        return new JedisConnectionFactory(redisStandaloneConfiguration, jedisClientConfiguration);
//    }

    @Bean
    public RedisTemplate getRedisTemplate(RedisConnectionFactory factory) {
        RedisTemplate redisTemplate = new RedisTemplate();
        redisTemplate.setConnectionFactory(factory);
        //设置key的数据类型
        RedisSerializer<String> redisSerializer = new StringRedisSerializer();//Long类型不可以会出现异常信息;
        //设置value的数据类型
//        Jackson2JsonRedisSerializer jackson2JsonRedisSerializer = new Jackson2JsonRedisSerializer(JSONObject.class);
//        redisTemplate.setKeySerializer(redisSerializer);
//        redisTemplate.setValueSerializer(jackson2JsonRedisSerializer);
//        redisTemplate.setHashValueSerializer(jackson2JsonRedisSerializer);
        redisTemplate.setKeySerializer(redisSerializer);
        return redisTemplate;
    }

    @Bean
    public StringRedisTemplate getStringRedisTemplate(JedisConnectionFactory factory){
        StringRedisTemplate stringTemplate = new StringRedisTemplate();
        stringTemplate.setConnectionFactory(factory);
        RedisSerializer<String> redisSerializer = new StringRedisSerializer();//Long类型不可以会出现异常信息;
        stringTemplate.setKeySerializer(redisSerializer);
        stringTemplate.setHashKeySerializer(redisSerializer);
        stringTemplate.setValueSerializer(redisSerializer);
        stringTemplate.afterPropertiesSet();
        return stringTemplate;
    }




    @Bean
    public IRedisCacheService getRedisCacheService(JedisConnectionFactory factory) {
        RedisCacheServiceImpl redisService = new RedisCacheServiceImpl();
        redisService.setRedisTemplate(getRedisTemplate(factory));
        redisService.setStrRedisTemplate(getStringRedisTemplate(factory));
        return redisService;
    }

    @Bean
    public JedisCluster getJedisCluster() {
        JedisPoolConfig poolConfig = new JedisPoolConfig();
        poolConfig.setMaxTotal(100);
        poolConfig.setMaxIdle(20);
        poolConfig.setMinIdle(10);
        poolConfig.setBlockWhenExhausted(true);
        poolConfig.setMaxWaitMillis(3000);
        poolConfig.setTestOnBorrow(false);
        poolConfig.setTestOnReturn(false);
        poolConfig.setTestWhileIdle(true);
        poolConfig.setMinEvictableIdleTimeMillis(60000);
        poolConfig.setTimeBetweenEvictionRunsMillis(30000);
        poolConfig.setNumTestsPerEvictionRun(-1);
        List<String> serverArray =  clusterProperties.getNodes();
        Set<HostAndPort> nodes = new HashSet<>();

        for (String ipPort : serverArray) {
            String[] ipPortPair = ipPort.split(":");
            nodes.add(new HostAndPort(ipPortPair[0].trim(), Integer.valueOf(ipPortPair[1].trim())));
        }
        JedisCluster result = new JedisCluster(nodes,5000,3000,10,env.getProperty("spring.redis.password"),poolConfig);
        return result;
    }

}


package com.cmcc.cache.configuration;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;
import java.util.List;

/**
 * @Auther:
 * @Date: 2019/9/17 10:49
 * @Description:
 */
@Component
@ConfigurationProperties(prefix = "spring.redis.cluster")
public class RedisConfigurationProperties {
    /** 节点,格式 host:port */
    private List<String> nodes;
    /**  */
    private Integer maxRedirects = 1;



    public List<String> getNodes() {
        return nodes;
    }

    public void setNodes(List<String> nodes) {
        this.nodes = nodes;
    }

    public Integer getMaxRedirects() {
        return maxRedirects;
    }

    public void setMaxRedirects(Integer maxRedirects) {
        this.maxRedirects = maxRedirects;
    }
}


package com.cmcc.cache.redis;

import org.springframework.data.redis.core.Cursor;
import org.springframework.data.redis.core.ScanOptions;

import java.io.Serializable;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.TimeUnit;

/**
 * IRedisCacheService
 */
public interface IRedisCacheService {
    /**
     * 单节点遍历对应的key
     * @param options
     * @return
     */
    public Cursor scan(ScanOptions options);

    /**
     * 匹配获取所有key
     * @param pattern
     * @return
     */
    public List<String> getRedisKeys(String pattern);

    /**
     * 获取获取
     *
     * @param key
     *            缓存键值
     * @return 缓存对象
     */
    public Object getObject(String key);

    /**
     *
     * @param key
     * @return
     */
    public String getObjectForString(String key);

    /**
     * 获取并自动转型
     *
     * @param key
     * @param requiredType
     * @return
     */
    public <T> T get(String key, Class<T> requiredType);

    /**
     * 删除缓存
     *
     * @param key
     *            缓存键值
     */
    public int removeObject(String key);

    /**
     * 保存缓存
     *
     * @param key
     *            缓存键值
     * @param object
     *            缓存对象
     */
    public int saveObject(String key, Serializable object);

    /**
     * 保存对象并设置失效时间 常用方式如下： 1000毫秒后失效： <code> saveWithExpireTime(key,
     * serializebleObject, 1000, TimeUnit.MILLISECONDS); <code> 5秒后失效: <code>
     * saveWithExpireTime(key, serializebleObject, 1000, TimeUnit.SECONDS);
     * <code>
     *
     * @param key
     * @param object
     * @param timeout
     */
    public boolean saveWithExpireTime(String key, Serializable object, long timeout, TimeUnit unit);

    /**
     *
     * @param key
     * @param value
     * @return
     */
    public void saveObjectForString(String key, String value);

    /**
     * 获取map
     *
     * @param key
     * @return map形式的缓存
     */
    public Map<String, String> getRedisMap(String key);


    /**
     *
     * @param key
     * @param mapKey
     * @return
     */
    public Object getRedisMapValue(String key,String mapKey);

    /**
     * 保存map形式缓存
     *
     * @param key
     *            缓存键值
     * @param map
     *            缓存map
     *
     */
    public void saveRedisMap(String key, Map<String, String> map);

    /**
     *
     * @param map
     */
    public void multiSet(Map<String, String> map);


    /**
     *
     * @param key
     * @param map
     */
    public void saveRedisObjectMap(String key, Map<String, Serializable> map);

    /**
     * 添加一个对应关系(map形式)
     *
     * @param key
     *            缓存键值
     * @param fieid
     *            缓存map键值
     * @param value
     *            缓存map值
     */
    public void saveRedisMap(String key, String fieid, String value);

    /**
     * 添加list
     *
     * @param key
     *            缓存键值
     * @param list
     *            存放的list数据
     */
    // public void saveStringList(String key, List<String> list);

    /**
     * 获取list
     *
     * @param key
     *            缓存键值
     * @return list 获取存放的list数据（String类型）
     */
    // public List<String> getStringList(String key);

    /**
     * 获取list
     *
     * @param key
     *            缓存键值
     * @return list 获取存放的list数据（String类型）
     */
    public List<? extends Serializable> getObjectList(String key);

    /**
     * 添加list
     *
     * @param key
     *            缓存键值
     * @param list
     *            存放的list数据
     */
    public void saveObjectList(String key, List<? extends Serializable> list);

    /**
     * 移除键值为key的list数据
     *
     * @param key
     *            缓存键值
     */
    public void removeRedisList(String key);

    /**
     * 保存list
     *
     * @param key
     * @param list
     */
    public void saveRedisList(String key, List<? extends Serializable> list);

    /**
     * 获取list
     *
     * @param key
     * @return List<String>
     */
    public List<String> getRedisList(String key);

    /**
     * 删除所有的key
     */
    public void delete(Serializable key);

    /**
     * 删除所有的key
     */
    public void delete(Collection<Serializable> keys);

    /**
     * 加入值到Set,不会出现重复的情况
     */
    public Long addToSet(Serializable serializable, Serializable... values);

    /**
     * values是否为key set的成员
     * @param key
     * @param values
     * @return
     */
    public Boolean isSetMember(Serializable key, Serializable values);

    /**
     * 删除Set,不会出现重复的情况
     */
    public Long removeFromSet(Serializable key, Serializable... values);

    /**
     * 是否存在
     *
     * @param key
     * @return
     */
    public Set<Serializable> getSet(Serializable key);

    /**
     * 设置过期时间
     *
     * @param key
     *            缓存键值
     * @return 缓存对象
     */
    public Object expire(Serializable key, long timeout, TimeUnit unit);

    /**
     * 获得所有的hashkey
     *
     * @param key
     * @return
     */
    public Set<Object> hashKeys(Serializable key);

    /**
     * 获得所有的value
     *
     * @param key
     * @return
     */
    public List<Object> hashVals(Serializable key);

    /**
     * 增加hash对
     *
     * @param key
     * @return
     */
    public void hashPut(Serializable key, Serializable hashkey, Serializable val);

    /**
     * 从map中增加hash对
     *
     * @param key
     * @param map
     */
    public void hashPutAll(Serializable key,
                           Map<? extends Serializable, ? extends Serializable> map);

    /**
     * 如果hashkey不存在再增加hash对
     *
     * @param key
     * @param hashkey
     * @param val
     */
    public void hashPutIfAbsent(Serializable key, Serializable hashkey, Serializable val);

    /**
     * 是否存在hashkey
     *
     * @param key
     * @param hashkey
     * @return
     */
    public Boolean hashExistKey(Serializable key, Serializable hashkey);

    /**
     * 获得摸个hashkey的值
     *
     * @param key
     * @param hashkey
     * @return
     */
    public Object hashGet(Serializable key, Serializable hashkey);

    /**
     * 获得所有的hash键值对
     *
     * @param key
     * @return
     */
    public Map<Object, Object> hashEntries(Serializable key);

    /**
     * 删除某个键值对
     *
     * @param key
     * @param hashkey
     */
    public void hashDelete(Serializable key, Serializable hashkey);

    /**
     * 删除多个键值对
     *
     * @param key
     * @param hashkey
     */
    public void hashDelete(Serializable key, Serializable... hashKeys);

    /**
     * 判断是否包含这个key
     */
    public boolean hasKey(String key);
-->

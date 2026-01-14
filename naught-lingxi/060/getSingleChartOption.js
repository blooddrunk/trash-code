// CLID-00KSEU

import echarts from 'echarts';
export const getSingleChartOption = (title, xAxisData, yAxisData, type, xShow) => {
    // 数据过滤
    const xAxisData1 = [];
    const yAxisData1 = [];
    for (let i = 0; i < xAxisData.length; i++) {
        if (xAxisData[i]) {
            xAxisData1.push(xAxisData[i]);
            yAxisData1.push(yAxisData[i]);
        }
    }
    xAxisData = xAxisData1;
    yAxisData = yAxisData1;
    let unit = '';
    let formateTitle = '';
    if (title.indexOf('（') > -1) {
        unit = title.split('（')[1].split('）')[0];
        formateTitle = title.split('（')[0];
        console.log(formateTitle + unit);
    } else {
        formateTitle = title;
    }
    const series = [
        {
            name:formateTitle,
            type:type ? type : 'line',
            smooth: true,
            barMaxWidth: 15,
            yAxisIndex: '0',
            data: yAxisData,
            symbol: 'path://M30.9,53.2C16.8,53.2,5.3,41.7,5.3,27.6S16.8,2,30.9,2C45,2,56.4,13.5,56.4,27.6S45,53.2,30.9,53.2z M30.9,3.5C17.6,3.5,6.8,14.4,6.8,27.6c0,13.3,10.8,24.1,24.101,24.1C44.2,51.7,55,40.9,55,27.6C54.9,14.4,44.1,3.5,30.9,3.5z M36.9,35.8c0,0.601-0.4,1-0.9,1h-1.3c-0.5,0-0.9-0.399-0.9-1V19.5c0-0.6,0.4-1,0.9-1H36c0.5,0,0.9,0.4,0.9,1V35.8z M27.8,35.8 c0,0.601-0.4,1-0.9,1h-1.3c-0.5,0-0.9-0.399-0.9-1V19.5c0-0.6,0.4-1,0.9-1H27c0.5,0,0.9,0.4,0.9,1L27.8,35.8L27.8,35.8z',
            symbolSize: 13,
            lineStyle: {
                color: '#1abee1',
                width: 1
            },
            itemStyle: {
                barBorderRadius: [15, 15, 0, 0],
                borderWidth: type == 'line' ? 3 : 0,
                margin: 3,
                borderColor: type == 'line' ? '#1abee1' : '',
                color: type == 'line' 
                    ? '#1abee1'
                    : new echarts.graphic.LinearGradient(
                        0, 0, 0, 1,
                        [
                            {offset: 0, color: '#83bff6'},
                            {offset: 0.5, color: '#188df0'},
                            {offset: 1, color: '#188df0'}
                        ]
                    ),
                color: '#1abee1',
                shadowColor: type == 'line' ? 'rgba(0, 0, 0, 0.5)' : '',
                shadowBlur: 10
            }
        }
    ];

    const xAxis = [
        {
            name: type == 'line' ? '时刻' : '',
            nameTextStyle: {
                align: 'center',
                padding: [0, 0, 0, 20],
                color: 'rgba(255, 255, 255, 0.6)'
            },
            type: 'category',
            data: xAxisData,
            axisLine: {
                lineStyle: {
                    color: '#09618a'
                }
            },
            axisLabel: {
                formatter (value) {
                    return (xShow ? value.substring(0,1) : value);  // 河北坐标轴相关
                },
                color: '#ffffff',
                fontStyle: xAxisData && xAxisData.length > 0 && xAxisData[0].indexOf('-') > -1 ? 'normal' : 'normal',
                interval: xAxisData && xAxisData.length > 0 && xAxisData[0].indexOf('-') > -1 ? 'auto' : type == 'line' ? 'auto' : 0  // 日期之外强制横坐标全部显示
            }
        }
    ];
    const yAxis = [
        {
            type: 'value',
            name: title,
            nameTextStyle: {
                align: 'center',
                padding: [0, 0, 0, 20],
                color: 'rgba(255, 255, 255, 0.6)'
            },
            min: 0,
            max: 10000,
            splitNumber: 3,
            splitLine: {
                show: false
            },
            axisLabel: {
                color: 'rgba(255, 255, 255, 0.6)',
                formatter: '{value}'
            },
            axisLine: {
                lineStyle: {
                    color: '#09618a'
                }
            }
        }
    ];
    
    const tooltip = {
        trigger: 'axis',
        formatter: data => {
            let str = `${data[0].name}<br />`;
            data.forEach((item) => {
                if (unit === '万') {
                    str += `${item.marker.replace('[object Object]', '#01A9F0')} ${item.seriesName}： ${item.value > 1 ? Number(item.value).toFixed(2) : (item.value * 10000).toFixed(0)}${item.value > 1 ? unit : ''}<br />`;
                } else {
                    str += `${item.marker.replace('[object Object]', '#01A9F0')} ${item.seriesName}： ${item.value}${unit}<br />`;
                }
            });
            return str;
        },
        axisPointer: {
            type: 'cross',
            crossStyle: {
                color: '#999'
            }
        }
    };

    // 字体颜色
    const textStyle = {
        // color: 'rgba(12, 133, 210, 1)'
        color: '#ffffff'
    };

    const legend = {
        show: false,
        bottom: 10,
        left: 'center',
        data: [
            {
                name: formateTitle,
                icon: 'roundRect',
                textStyle: {
                    color: '#00c1de'
                }
            }
        ]
    };
    
    return {
        color: ['#01A9F0', '#facc14'],
        textStyle,
        legend,
        xAxis,
        yAxis,
        series,
        tooltip,
        grid: {
            backgroundColor: 'red'
        }
    };
};

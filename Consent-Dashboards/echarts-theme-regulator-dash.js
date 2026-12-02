(function(){
  if (typeof echarts === 'undefined') return;
  echarts.registerTheme('regulator-dash', {
    color: ['#2563EB','#1D4ED8','#3B82F6','#60A5FA','#93C5FD','#BFDBFE'],
    backgroundColor: 'transparent',
    textStyle: { fontFamily: 'Geist, sans-serif', color: '#0B1A33' },
    title: { textStyle: { color: '#0B1A33' } },
    legend: { textStyle: { color: '#5C6781' } },
    categoryAxis: { axisLine: { lineStyle: { color: '#E4E8F0' } }, axisLabel: { color: '#5C6781' }, splitLine: { show: false } },
    valueAxis: { axisLine: { show: false }, axisLabel: { color: '#5C6781' }, splitLine: { lineStyle: { color: '#E4E8F0', type: 'dashed' } } }
  });
})();

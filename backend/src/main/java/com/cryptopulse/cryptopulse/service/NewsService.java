package com.cryptopulse.cryptopulse.service;

import org.springframework.cache.annotation.Cacheable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.server.ResponseStatusException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.w3c.dom.Document;
import org.w3c.dom.Element;
import org.w3c.dom.NodeList;
import org.xml.sax.InputSource;

import javax.xml.parsers.DocumentBuilder;
import javax.xml.parsers.DocumentBuilderFactory;
import java.io.StringReader;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class NewsService {

    private static final Logger logger = LoggerFactory.getLogger(NewsService.class);

    // Multiple verified crypto news sources (public RSS).
    private static final List<Map<String, String>> SOURCES = List.of(
            Map.of("name", "Cointelegraph", "url", "https://cointelegraph.com/rss"),
            Map.of("name", "CoinDesk", "url", "https://www.coindesk.com/arc/outboundfeeds/rss/"),
            Map.of("name", "Decrypt", "url", "https://decrypt.co/feed"),
            Map.of("name", "The Block", "url", "https://www.theblock.co/rss.xml"),
            Map.of("name", "Bitcoin Magazine", "url", "https://bitcoinmagazine.com/feed")
    );

    private final RestTemplate restTemplate = new RestTemplate();

    @Cacheable("news")
    public List<Map<String, String>> getCryptoNews() {
        List<Map<String, String>> newsList = new ArrayList<>();
        Map<String, String> seen = new LinkedHashMap<>();

        for (Map<String, String> source : SOURCES) {
            String name = source.get("name");
            String url = source.get("url");
            try {
                String rssXml = restTemplate.getForObject(url, String.class);
                DocumentBuilderFactory factory = DocumentBuilderFactory.newInstance();
                factory.setFeature("http://apache.org/xml/features/nonvalidating/load-external-dtd", false);
                DocumentBuilder builder = factory.newDocumentBuilder();
                Document doc = builder.parse(new InputSource(new StringReader(rssXml)));

                NodeList items = doc.getElementsByTagName("item");
                for (int i = 0; i < items.getLength(); i++) {
                    Element item = (Element) items.item(i);
                    String title = getTagValue("title", item);
                    String link = getTagValue("link", item);
                    String pubDate = getTagValue("pubDate", item);
                    if (title.isBlank() || link.isBlank()) continue;
                    if (seen.containsKey(link)) continue;

                    Map<String, String> news = new LinkedHashMap<>();
                    news.put("title", title);
                    news.put("link", link);
                    news.put("date", pubDate.length() > 17 ? pubDate.substring(0, 16) : pubDate);
                    news.put("source", name);
                    news.put("image", extractImage(item));
                    seen.put(link, name);
                    newsList.add(news);
                    if (newsList.size() >= 40) break;
                }
            } catch (Exception e) {
                logger.warn("News source {} unavailable: {}", name, e.getMessage());
            }
            if (newsList.size() >= 40) break;
        }

        if (newsList.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Crypto news providers are unavailable");
        }
        return newsList;
    }

    private String extractImage(Element item) {
        try {
            NodeList media = item.getElementsByTagName("media:thumbnail");
            if (media.getLength() > 0) {
                String url = ((Element) media.item(0)).getAttribute("url");
                if (!url.isBlank()) return url;
            }
        } catch (Exception ignored) {
        }
        try {
            NodeList media = item.getElementsByTagName("media:content");
            if (media.getLength() > 0) {
                String url = ((Element) media.item(0)).getAttribute("url");
                if (!url.isBlank()) return url;
            }
        } catch (Exception ignored) {
        }
        try {
            NodeList enclosure = item.getElementsByTagName("enclosure");
            if (enclosure.getLength() > 0) {
                String url = ((Element) enclosure.item(0)).getAttribute("url");
                if (!url.isBlank() && url.matches("(?i).*\\.(jpg|jpeg|png|webp).*")) return url;
            }
        } catch (Exception ignored) {
        }
        return "";
    }

    private String getTagValue(String tag, Element element) {
        try {
            NodeList nodeList = element.getElementsByTagName(tag).item(0).getChildNodes();
            return nodeList.item(0).getNodeValue();
        } catch (Exception e) {
            return "";
        }
    }
}
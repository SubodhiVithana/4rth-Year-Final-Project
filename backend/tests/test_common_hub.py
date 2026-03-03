"""
Test Suite for Common Hub Feature
=================================
Tests all 5 Common Hub API endpoints:
A. Industry Benchmarks - /api/common/benchmarks
B. Cross-Industry Insights - /api/common/insights
C. Market Intelligence - /api/common/market-intelligence
D. Collaboration Features - /api/common/collaboration
E. Data Quality Score - /api/common/data-quality-benchmark
"""

import pytest
import requests
import hashlib
import os

# Base URL for API testing
BASE_URL = os.environ.get('VITE_BACKEND_URL', 'https://combo-engine-popup.preview.emergentagent.com').rstrip('/')

# Test credentials
TEST_EMAIL = "admin@testmfg.com"
TEST_REGISTRATION_NO = "REG20260226683847"
TEST_PUBLIC_KEY = "c966c0b0d402b0104c225e829451742e4c13d26f3e9292ef750e3a54fc1e5aad"


@pytest.fixture(scope="module")
def auth_token():
    """Get authentication token using ZKP auth flow"""
    # Step 1: Get challenge
    challenge_resp = requests.post(
        f"{BASE_URL}/api/auth/challenge",
        json={"email": TEST_EMAIL, "registration_no": TEST_REGISTRATION_NO}
    )
    
    if challenge_resp.status_code != 200:
        pytest.skip(f"Could not get challenge: {challenge_resp.text}")
    
    challenge = challenge_resp.json()["challenge"]
    
    # Step 2: Compute proof = sha256(challenge + public_key)[:32]
    proof = hashlib.sha256((challenge + TEST_PUBLIC_KEY).encode()).hexdigest()[:32]
    
    # Step 3: Verify and get token
    verify_resp = requests.post(
        f"{BASE_URL}/api/auth/verify",
        json={
            "email": TEST_EMAIL,
            "registration_no": TEST_REGISTRATION_NO,
            "challenge": challenge,
            "proof": proof
        }
    )
    
    if verify_resp.status_code != 200:
        pytest.skip(f"Auth failed: {verify_resp.text}")
    
    return verify_resp.json()["token"]


@pytest.fixture
def auth_headers(auth_token):
    """Return authorization headers"""
    return {"Authorization": f"Bearer {auth_token}"}


class TestCommonHubBenchmarks:
    """Section A: Industry Benchmarks Dashboard Tests"""
    
    def test_benchmarks_endpoint_returns_200(self, auth_headers):
        """Test that benchmarks endpoint is accessible"""
        response = requests.get(f"{BASE_URL}/api/common/benchmarks", headers=auth_headers)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
    
    def test_benchmarks_has_your_position(self, auth_headers):
        """Test benchmarks contains your_position with percentile"""
        response = requests.get(f"{BASE_URL}/api/common/benchmarks", headers=auth_headers)
        data = response.json()
        
        assert "your_position" in data
        assert "percentile" in data["your_position"]
        assert "rank_label" in data["your_position"]
        assert "performance_index" in data["your_position"]
    
    def test_benchmarks_has_regional_comparison(self, auth_headers):
        """Test benchmarks contains regional comparison data"""
        response = requests.get(f"{BASE_URL}/api/common/benchmarks", headers=auth_headers)
        data = response.json()
        
        assert "regional_comparison" in data
        assert isinstance(data["regional_comparison"], list)
        assert len(data["regional_comparison"]) > 0
        
        # Check first region has required fields
        first_region = data["regional_comparison"][0]
        assert "region" in first_region
        assert "industry_avg" in first_region
        assert "your_performance" in first_region
    
    def test_benchmarks_has_market_share_estimate(self, auth_headers):
        """Test benchmarks contains market share estimate"""
        response = requests.get(f"{BASE_URL}/api/common/benchmarks", headers=auth_headers)
        data = response.json()
        
        assert "market_share_estimate" in data
        assert "estimated_share" in data["market_share_estimate"]
        assert "industry_concentration" in data["market_share_estimate"]
        assert "top_5_share" in data["market_share_estimate"]
    
    def test_benchmarks_has_trend_indicators(self, auth_headers):
        """Test benchmarks contains trend indicators"""
        response = requests.get(f"{BASE_URL}/api/common/benchmarks", headers=auth_headers)
        data = response.json()
        
        assert "trend_indicators" in data
        assert "industry_growth" in data["trend_indicators"]
        assert "your_growth" in data["trend_indicators"]
        assert "trend" in data["trend_indicators"]
    
    def test_benchmarks_has_seasonal_patterns(self, auth_headers):
        """Test benchmarks contains seasonal patterns for charts"""
        response = requests.get(f"{BASE_URL}/api/common/benchmarks", headers=auth_headers)
        data = response.json()
        
        assert "seasonal_patterns" in data
        assert isinstance(data["seasonal_patterns"], list)
        assert len(data["seasonal_patterns"]) == 4  # Q1, Q2, Q3, Q4
        
        for pattern in data["seasonal_patterns"]:
            assert "quarter" in pattern
            assert "industry_index" in pattern
            assert "your_index" in pattern


class TestCommonHubInsights:
    """Section B: Cross-Industry Insights Tests"""
    
    def test_insights_endpoint_returns_200(self, auth_headers):
        """Test that insights endpoint is accessible"""
        response = requests.get(f"{BASE_URL}/api/common/insights", headers=auth_headers)
        assert response.status_code == 200
    
    def test_insights_has_performance_distribution(self, auth_headers):
        """Test insights contains performance distribution"""
        response = requests.get(f"{BASE_URL}/api/common/insights", headers=auth_headers)
        data = response.json()
        
        assert "performance_distribution" in data
        assert "your_percentile" in data["performance_distribution"]
        assert "distribution" in data["performance_distribution"]
        assert isinstance(data["performance_distribution"]["distribution"], list)
    
    def test_insights_has_key_insights(self, auth_headers):
        """Test insights contains key insights with confidence scores"""
        response = requests.get(f"{BASE_URL}/api/common/insights", headers=auth_headers)
        data = response.json()
        
        assert "key_insights" in data
        assert len(data["key_insights"]) > 0
        
        first_insight = data["key_insights"][0]
        assert "title" in first_insight
        assert "insight" in first_insight
        assert "confidence" in first_insight
        assert "relevance" in first_insight
    
    def test_insights_has_best_practices(self, auth_headers):
        """Test insights contains best practices with adoption rates"""
        response = requests.get(f"{BASE_URL}/api/common/insights", headers=auth_headers)
        data = response.json()
        
        assert "best_practices" in data
        assert len(data["best_practices"]) > 0
        
        for practice in data["best_practices"]:
            assert "practice" in practice
            assert "adoption_rate" in practice
            assert "impact" in practice
    
    def test_insights_has_emerging_opportunities(self, auth_headers):
        """Test insights contains emerging opportunities"""
        response = requests.get(f"{BASE_URL}/api/common/insights", headers=auth_headers)
        data = response.json()
        
        assert "emerging_opportunities" in data
        assert len(data["emerging_opportunities"]) > 0
        
        for opp in data["emerging_opportunities"]:
            assert "opportunity" in opp
            assert "growth_potential" in opp
            assert "competition" in opp


class TestCommonHubMarketIntelligence:
    """Section C: Market Intelligence Tests"""
    
    def test_market_intelligence_endpoint_returns_200(self, auth_headers):
        """Test that market intelligence endpoint is accessible"""
        response = requests.get(f"{BASE_URL}/api/common/market-intelligence", headers=auth_headers)
        assert response.status_code == 200
    
    def test_market_intel_has_economic_indicators(self, auth_headers):
        """Test market intel contains economic indicators"""
        response = requests.get(f"{BASE_URL}/api/common/market-intelligence", headers=auth_headers)
        data = response.json()
        
        assert "economic_indicators" in data
        indicators = data["economic_indicators"]
        assert "gdp_growth" in indicators
        assert "manufacturing_contribution" in indicators
        assert "inflation_rate" in indicators
        assert "currency_trend" in indicators
        assert "export_growth" in indicators
    
    def test_market_intel_has_sector_trends(self, auth_headers):
        """Test market intel contains sector trends"""
        response = requests.get(f"{BASE_URL}/api/common/market-intelligence", headers=auth_headers)
        data = response.json()
        
        assert "sector_trends" in data
        assert len(data["sector_trends"]) > 0
        
        for sector in data["sector_trends"]:
            assert "sector" in sector
            assert "growth" in sector
            assert "outlook" in sector
            assert "demand_signal" in sector
    
    def test_market_intel_has_supply_chain_insights(self, auth_headers):
        """Test market intel contains supply chain insights"""
        response = requests.get(f"{BASE_URL}/api/common/market-intelligence", headers=auth_headers)
        data = response.json()
        
        assert "supply_chain_insights" in data
        supply = data["supply_chain_insights"]
        assert "raw_material_index" in supply
        assert "logistics_efficiency" in supply
        assert "supplier_reliability" in supply
        assert "lead_time_trend" in supply
        assert "disruption_risk" in supply
    
    def test_market_intel_has_regional_economics(self, auth_headers):
        """Test market intel contains regional economics"""
        response = requests.get(f"{BASE_URL}/api/common/market-intelligence", headers=auth_headers)
        data = response.json()
        
        assert "regional_economics" in data
        assert len(data["regional_economics"]) > 0
        
        for region in data["regional_economics"]:
            assert "region" in region
            assert "industrial_activity" in region
            assert "infrastructure" in region
            assert "growth_forecast" in region
    
    def test_market_intel_has_demand_signals(self, auth_headers):
        """Test market intel contains demand signals"""
        response = requests.get(f"{BASE_URL}/api/common/market-intelligence", headers=auth_headers)
        data = response.json()
        
        assert "demand_signals" in data
        assert len(data["demand_signals"]) > 0


class TestCommonHubCollaboration:
    """Section D: Collaboration Features Tests"""
    
    def test_collaboration_endpoint_returns_200(self, auth_headers):
        """Test that collaboration endpoint is accessible"""
        response = requests.get(f"{BASE_URL}/api/common/collaboration", headers=auth_headers)
        assert response.status_code == 200
    
    def test_collaboration_has_forum_discussions(self, auth_headers):
        """Test collaboration contains forum discussions"""
        response = requests.get(f"{BASE_URL}/api/common/collaboration", headers=auth_headers)
        data = response.json()
        
        assert "forum_discussions" in data
        assert isinstance(data["forum_discussions"], list)
        
        if len(data["forum_discussions"]) > 0:
            disc = data["forum_discussions"][0]
            assert "id" in disc
            assert "title" in disc
            assert "author" in disc
            assert "replies" in disc
            assert "category" in disc
    
    def test_collaboration_has_discussion_categories(self, auth_headers):
        """Test collaboration contains discussion categories"""
        response = requests.get(f"{BASE_URL}/api/common/collaboration", headers=auth_headers)
        data = response.json()
        
        assert "discussion_categories" in data
        assert len(data["discussion_categories"]) > 0
        
        for cat in data["discussion_categories"]:
            assert "name" in cat
            assert "count" in cat
    
    def test_collaboration_has_shared_resources(self, auth_headers):
        """Test collaboration contains shared resources"""
        response = requests.get(f"{BASE_URL}/api/common/collaboration", headers=auth_headers)
        data = response.json()
        
        assert "shared_resources" in data
        assert len(data["shared_resources"]) > 0
        
        for resource in data["shared_resources"]:
            assert "title" in resource
            assert "type" in resource
            assert "downloads" in resource
            assert "rating" in resource
    
    def test_collaboration_has_recommended_models(self, auth_headers):
        """Test collaboration contains recommended models"""
        response = requests.get(f"{BASE_URL}/api/common/collaboration", headers=auth_headers)
        data = response.json()
        
        assert "recommended_models" in data
        assert len(data["recommended_models"]) > 0
        
        for model in data["recommended_models"]:
            assert "name" in model
            assert "accuracy" in model
            assert "users" in model
            assert "use_case" in model
    
    def test_collaboration_has_opportunities(self, auth_headers):
        """Test collaboration contains collaboration opportunities"""
        response = requests.get(f"{BASE_URL}/api/common/collaboration", headers=auth_headers)
        data = response.json()
        
        assert "collaboration_opportunities" in data
        assert len(data["collaboration_opportunities"]) > 0
        
        for opp in data["collaboration_opportunities"]:
            assert "type" in opp
            assert "description" in opp
            assert "interested" in opp


class TestCommonHubDataQuality:
    """Section E: Data Quality Score Tests"""
    
    def test_data_quality_endpoint_returns_200(self, auth_headers):
        """Test that data quality endpoint is accessible"""
        response = requests.get(f"{BASE_URL}/api/common/data-quality-benchmark", headers=auth_headers)
        assert response.status_code == 200
    
    def test_data_quality_has_your_score(self, auth_headers):
        """Test data quality contains your quality score"""
        response = requests.get(f"{BASE_URL}/api/common/data-quality-benchmark", headers=auth_headers)
        data = response.json()
        
        assert "your_quality_score" in data
        score = data["your_quality_score"]
        assert "overall" in score
        assert "completeness" in score
        assert "consistency" in score
        assert "timeliness" in score
        assert "accuracy" in score
    
    def test_data_quality_has_industry_benchmark(self, auth_headers):
        """Test data quality contains industry benchmark"""
        response = requests.get(f"{BASE_URL}/api/common/data-quality-benchmark", headers=auth_headers)
        data = response.json()
        
        assert "industry_benchmark" in data
        benchmark = data["industry_benchmark"]
        assert "overall" in benchmark
        assert "completeness" in benchmark
        assert "consistency" in benchmark
    
    def test_data_quality_has_field_analysis(self, auth_headers):
        """Test data quality contains field analysis"""
        response = requests.get(f"{BASE_URL}/api/common/data-quality-benchmark", headers=auth_headers)
        data = response.json()
        
        assert "field_analysis" in data
        assert len(data["field_analysis"]) > 0
        
        for field in data["field_analysis"]:
            assert "field" in field
            assert "completeness" in field
            assert "status" in field
    
    def test_data_quality_has_improvement_suggestions(self, auth_headers):
        """Test data quality contains improvement suggestions"""
        response = requests.get(f"{BASE_URL}/api/common/data-quality-benchmark", headers=auth_headers)
        data = response.json()
        
        assert "improvement_suggestions" in data
        assert len(data["improvement_suggestions"]) > 0
        
        for suggestion in data["improvement_suggestions"]:
            assert "priority" in suggestion
            assert "suggestion" in suggestion
            assert "impact" in suggestion
    
    def test_data_quality_has_analytics_readiness(self, auth_headers):
        """Test data quality contains analytics readiness flags"""
        response = requests.get(f"{BASE_URL}/api/common/data-quality-benchmark", headers=auth_headers)
        data = response.json()
        
        assert "analytics_readiness" in data
        readiness = data["analytics_readiness"]
        assert "forecasting" in readiness
        assert "ab_testing" in readiness
        assert "federated_learning" in readiness
        assert "combo_analysis" in readiness
    
    def test_data_quality_has_data_volume(self, auth_headers):
        """Test data quality contains data volume info"""
        response = requests.get(f"{BASE_URL}/api/common/data-quality-benchmark", headers=auth_headers)
        data = response.json()
        
        assert "data_volume" in data
        volume = data["data_volume"]
        assert "your_records" in volume
        assert "industry_avg" in volume
        assert "percentile" in volume


class TestCommonHubAuth:
    """Test authentication requirements for Common Hub endpoints"""
    
    def test_benchmarks_requires_auth(self):
        """Test benchmarks endpoint requires authentication"""
        response = requests.get(f"{BASE_URL}/api/common/benchmarks")
        assert response.status_code in [401, 403]
    
    def test_insights_requires_auth(self):
        """Test insights endpoint requires authentication"""
        response = requests.get(f"{BASE_URL}/api/common/insights")
        assert response.status_code in [401, 403]
    
    def test_market_intel_requires_auth(self):
        """Test market intelligence endpoint requires authentication"""
        response = requests.get(f"{BASE_URL}/api/common/market-intelligence")
        assert response.status_code in [401, 403]
    
    def test_collaboration_requires_auth(self):
        """Test collaboration endpoint requires authentication"""
        response = requests.get(f"{BASE_URL}/api/common/collaboration")
        assert response.status_code in [401, 403]
    
    def test_data_quality_requires_auth(self):
        """Test data quality endpoint requires authentication"""
        response = requests.get(f"{BASE_URL}/api/common/data-quality-benchmark")
        assert response.status_code in [401, 403]


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
